import assert from 'node:assert/strict';
import test from 'node:test';
import { classifyVoyageImport } from '../app/voyage-import-match.js';

const first = { id: 'a', sourceId: 'source', record: { day: '架空', extra: [null, 1] } };
const second = { id: 'b', sourceId: 'source', record: { ...first.record, extra: [1, null] } };

test('same origin and whole matching content finds the canonical existing ID', () => {
  assert.deepEqual(classifyVoyageImport([first, second], 'source', { extra: [1, null], day: '架空' }),
    { kind: 'duplicate', existingId: 'b' });
});

test('same origin with changed content is distinct, while unknown origin never deduplicates', () => {
  assert.deepEqual(classifyVoyageImport([first], 'source', second.record), { kind: 'conflict' });
  assert.deepEqual(classifyVoyageImport([first], null, first.record), { kind: 'unidentified' });
  assert.deepEqual(classifyVoyageImport([first], 'other', first.record), { kind: 'new' });
});

test('ambiguous duplicate records never select a current voyage automatically', () => {
  assert.deepEqual(classifyVoyageImport([first, { ...first, id: 'c' }], 'source', first.record),
    { kind: 'unidentified' });
});
