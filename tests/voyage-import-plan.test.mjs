import assert from 'node:assert/strict';
import test from 'node:test';
import { planVoyageArchiveImport } from '../app/voyage-import-plan.js';
import { createVoyageStore, VoyageStoreConflict } from '../app/voyage-store.js';

const existing = { id: 'old', sourceId: 'source', data: { note: '架空' }, future: [null, 1] };
const copy = { ...existing, id: 'file-copy' };
const changed = { ...existing, id: 'file-changed', future: [1, null] };
const noSource = { id: 'file-unknown', data: existing.data, future: existing.future };
const archive = { currentId: changed.id, voyages: [copy, changed, noSource] };

test('preview maps duplicate and distinct entries without making a current-voyage selection', () => {
  const ids = ['new-1', 'new-2'];
  const result = planVoyageArchiveImport({
    generation: 4, currentId: existing.id, voyages: [existing], verificationPending: false
  }, archive, () => ids.shift());
  assert.deepEqual(result, {
    expectedGeneration: 4,
    additions: [{ ...changed, id: 'new-1', recordId: 'new-1' }, { ...noSource, id: 'new-2', sourceId: 'new-2', recordId: 'new-2' }],
    entries: [
      { fileId: copy.id, targetId: existing.id, kind: 'duplicate' },
      { fileId: changed.id, targetId: 'new-1', kind: 'conflict' },
      { fileId: noSource.id, targetId: 'new-2', kind: 'unidentified' }
    ],
    suggestedCurrentId: 'new-1'
  });
  assert.equal(archive.voyages[1].id, 'file-changed');
});

test('preview refuses pending verification and colliding new IDs', () => {
  const snapshot = { generation: 4, voyages: [existing], verificationPending: true };
  assert.throws(() => planVoyageArchiveImport(snapshot, archive, () => 'new'), /awaiting verification/);
  assert.throws(() => planVoyageArchiveImport({ ...snapshot, verificationPending: false },
    archive, () => existing.id), /unique voyage ID/);
});

test('confirmation rejects stale preview and a refreshed plan leaves the current voyage intact', async () => {
  let state = { generation: 0, voyages: [existing], currentId: existing.id, pending: null, applied: [] };
  const store = createVoyageStore(async (_mode, action) =>
    action(structuredClone(state), next => { state = structuredClone(next); }));
  const file = { currentId: changed.id, voyages: [changed] };
  const stale = planVoyageArchiveImport(await store.read(), file, () => 'planned');
  await store.commit({ operationId: 'other-tab', expectedGeneration: 0, additions: [{ id: 'other', data: {} }] });
  await assert.rejects(store.commit({
    operationId: 'stale', expectedGeneration: stale.expectedGeneration, additions: stale.additions
  }), VoyageStoreConflict);
  const fresh = planVoyageArchiveImport(await store.read(), file, () => 'planned');
  assert.equal(await store.commit({
    operationId: 'confirmed', expectedGeneration: fresh.expectedGeneration, additions: fresh.additions
  }), 'applied');
  const current = await store.read();
  assert.equal(current.currentId, existing.id);
  assert.deepEqual(current.voyages.at(-1), { ...changed, id: 'planned', recordId: 'planned' });
  const repeated = planVoyageArchiveImport(current, file, () => assert.fail('must not allocate'));
  assert.equal(repeated.entries[0].kind, 'duplicate');
  assert.deepEqual(repeated.additions, []);
});

test('identity assigned to an unidentified import survives export without treating the original file as identified', () => {
  const archive = { currentId: null, voyages: [noSource] };
  const first = planVoyageArchiveImport({ generation: 0, voyages: [] }, archive, () => 'restored');
  const snapshot = { generation: 1, voyages: first.additions };
  const backup = { currentId: 'restored', voyages: first.additions };
  const repeatedBackup = planVoyageArchiveImport(snapshot, backup, () => assert.fail('must not allocate'));
  assert.deepEqual(repeatedBackup.additions, []);
  assert.equal(repeatedBackup.suggestedCurrentId, 'restored');
  const repeatedOriginal = planVoyageArchiveImport(snapshot, archive, () => 'separate');
  assert.equal(repeatedOriginal.entries[0].kind, 'unidentified');
  assert.equal(repeatedOriginal.additions[0].sourceId, 'separate');
});

test('unidentified entries cannot acquire an origin reserved by any incoming or existing voyage', () => {
  const reserved = { ...existing, sourceId: 'collision' };
  const input = { currentId: null, voyages: [noSource, reserved] };
  assert.throws(() => planVoyageArchiveImport({ generation: 0, voyages: [] }, input, () => 'collision'), TypeError);
  assert.throws(() => planVoyageArchiveImport({ generation: 0, voyages: [reserved] },
    { currentId: null, voyages: [noSource] }, () => 'collision'), TypeError);
});

test('identical known provenance cannot silently add more ambiguous records', () => {
  assert.throws(() => planVoyageArchiveImport({ generation: 0, voyages: [] },
    { currentId: null, voyages: [existing, copy] }, () => 'new'), /Ambiguous/);
  assert.throws(() => planVoyageArchiveImport({ generation: 0, voyages: [existing, copy] },
    { currentId: null, voyages: [copy] }, () => 'new'), /Ambiguous/);
});

test('distinct records that later converge are matched one-to-one after export', () => {
  const ids = ['a', 'b'];
  const first = planVoyageArchiveImport({ generation: 0, voyages: [] },
    { currentId: changed.id, voyages: [existing, changed] }, () => ids.shift());
  const converged = first.additions.map(voyage => ({ ...voyage, data: existing.data, future: existing.future }));
  const file = { currentId: 'b', voyages: converged };

  const sameStore = planVoyageArchiveImport({ generation: 1, voyages: converged }, file,
    () => assert.fail('must not allocate'));
  assert.deepEqual(sameStore.additions, []);
  assert.equal(sameStore.suggestedCurrentId, 'b');
  const newIds = ['new-a', 'new-b'];
  const fresh = planVoyageArchiveImport({ generation: 0, voyages: [] }, file, () => newIds.shift());
  assert.deepEqual(fresh.additions.map(v => [v.id, v.recordId]), [['new-a', 'a'], ['new-b', 'b']]);
  assert.equal(fresh.suggestedCurrentId, 'new-b');
  const repeated = planVoyageArchiveImport({ generation: 1, voyages: fresh.additions }, file,
    () => assert.fail('must not allocate'));
  assert.deepEqual(repeated.additions, []);
});

test('an edited file with the same record identity creates one separate record and resolves on repeat', () => {
  const base = { ...existing, recordId: 'record-1' };
  const variant = { ...base, id: 'file', data: { note: '別内容' } };
  const file = { currentId: 'file', voyages: [variant] };
  const first = planVoyageArchiveImport({ generation: 0, voyages: [base] }, file, () => 'branch');
  assert.deepEqual(first.additions, [{ ...variant, id: 'branch', recordId: 'branch', sourceRecordId: 'record-1' }]);
  const repeated = planVoyageArchiveImport({ generation: 1, voyages: [base, ...first.additions] },
    file, () => assert.fail('must not allocate again'));
  assert.deepEqual(repeated.additions, []);
  assert.equal(repeated.suggestedCurrentId, 'branch');
});

test('same record ID requires the same parent provenance before duplicate or separate import', () => {
  const saved = { ...existing, recordId: 'record', sourceRecordId: 'parent' };
  const input = { ...saved, id: 'file' };
  const snapshot = { generation: 1, voyages: [saved] };
  const plan = (stored, incoming) => planVoyageArchiveImport(stored,
    { currentId: incoming.id, voyages: [incoming] }, () => assert.fail('must not allocate'));

  assert.equal(plan(snapshot, input).entries[0].kind, 'duplicate');
  const { sourceRecordId, ...withoutParent } = input;
  for (const invalid of [withoutParent, { ...input, sourceRecordId: 'other' },
    { ...input, sourceRecordId: 'other', data: { note: '別の本文' } }]) {
    assert.throws(() => plan(snapshot, invalid), /Conflicting voyage record identity/);
  }
  assert.throws(() => plan({ ...snapshot, voyages: [withoutParent] }, input),
    /Conflicting voyage record identity/);

  const { recordId, ...legacy } = withoutParent;
  assert.equal(plan(snapshot, legacy).entries[0].kind, 'duplicate');
});
