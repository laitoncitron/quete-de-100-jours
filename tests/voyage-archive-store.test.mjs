import assert from 'node:assert/strict';
import test from 'node:test';
import { readVoyageArchiveEnvelope, writeVoyageArchiveEnvelope } from '../app/voyage-import-v2.js';
import { createVoyageStore } from '../app/voyage-store.js';

test('archive restores additively without changing current voyage until explicitly selected', async () => {
  const existing = { id: 'existing', data: { title: '架空の既存航海' } };
  const imported = { id: 'incoming', data: { title: '架空の別航海', extra: [null] } };
  const source = writeVoyageArchiveEnvelope({ voyages: [imported], currentId: imported.id });
  const archive = readVoyageArchiveEnvelope(source);

  let state = { generation: 0, voyages: [existing], currentId: existing.id, pending: null, applied: [] };
  const reopen = () => createVoyageStore(async (_mode, operation) =>
    operation(structuredClone(state), next => { state = structuredClone(next); }));

  const store = reopen();
  assert.equal(await store.commit({ operationId: 'add', expectedGeneration: 0, additions: archive.voyages }), 'applied');
  const restored = await reopen().read();
  assert.deepEqual(restored.voyages, [existing, imported]);
  assert.equal(restored.currentId, existing.id);

  assert.equal(await store.commit({
    operationId: 'switch', expectedGeneration: restored.generation, additions: [], currentId: archive.currentId
  }), 'applied');
  const final = await reopen().read();
  assert.deepEqual(readVoyageArchiveEnvelope(writeVoyageArchiveEnvelope({
    voyages: final.voyages, currentId: final.currentId
  })), { version: 2, voyages: [existing, imported], currentId: imported.id });
  assert.deepEqual(readVoyageArchiveEnvelope(source), archive);
});
