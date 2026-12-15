import assert from 'node:assert/strict';
import test from 'node:test';
import { readVoyageArchiveEnvelope, writeVoyageArchiveEnvelope } from '../app/voyage-import-v2.js';

const entry = { id: 'fictional-1', data: { future: { notes: ['架空', null] } } };
const archive = { version: 2, currentId: entry.id, voyages: [entry], future: { enabled: true } };
const read = value => readVoyageArchiveEnvelope(JSON.stringify(value));

test('archive envelope preserves nested and top-level unknown fields and accepts a valid empty archive', () => {
  assert.deepEqual(read(archive), archive);
  const empty = { version: 2, currentId: null, voyages: [] };
  assert.deepEqual(read(empty), empty);
});

test('archive envelope requires unique voyage IDs and a valid current reference', () => {
  assert.throws(() => read({ ...archive, voyages: [entry, entry] }), /duplicate voyage/);
  assert.throws(() => read({ ...archive, voyages: [{ ...entry, id: ' ' }] }), /Invalid/);
  assert.throws(() => read({ ...archive, currentId: 'missing' }), /Current voyage/);
  assert.throws(() => read({ ...archive, voyages: [] }), /Current voyage/);
});

test('archive envelope rejects malformed entries, with no partial result', () => {
  assert.throws(() => read({ ...archive, voyages: [entry, { id: 'other', data: [] }] }), /Invalid/);
  assert.throws(() => read({ ...archive, version: 3 }), /Unsupported/);
  assert.throws(() => readVoyageArchiveEnvelope('{"version":2,"currentId":null,"voyages":[],"voyages":[]}'), /Duplicate/);
});

test('draft archive round trip preserves all voyage IDs, current reference and JSON extensions', () => {
  const second = { id: 'fictional-2', sourceId: entry.id, data: { note: '別の記録', list: [null, 2] } };
  const snapshot = { ...archive, currentId: second.id, voyages: [entry, second] };
  assert.deepEqual(readVoyageArchiveEnvelope(writeVoyageArchiveEnvelope(snapshot)), snapshot);
  assert.throws(() => writeVoyageArchiveEnvelope({ ...snapshot, currentId: 'missing' }), /Current voyage/);
});
