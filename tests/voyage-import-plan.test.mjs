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
    additions: [{ ...changed, id: 'new-1' }, { ...noSource, id: 'new-2', sourceId: 'new-2' }],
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
  assert.deepEqual(current.voyages.at(-1), { ...changed, id: 'planned' });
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
