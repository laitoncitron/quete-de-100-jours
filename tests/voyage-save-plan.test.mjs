import assert from 'node:assert/strict';
import test from 'node:test';
import { prepareVoyageSave } from '../app/voyage-save-plan.js';

const snapshot = Object.freeze({ currentId: 'a', generation: 7 });
const data = {
  version: 1, step: 'intro', islands: {}, journals: {},
  future: { notes: [null, '架空の島\n⚓'] }
};

test('a save replaces only the current voyage and preserves the candidate unchanged', () => {
  const original = structuredClone(data);
  const { plan, retry } = prepareVoyageSave(data, snapshot, undefined, () => 'first');
  assert.deepEqual(plan, {
    operationId: 'first', expectedGeneration: 7, additions: [],
    replacement: { id: 'a', data: original }
  });
  assert.deepEqual(retry, { fingerprint: JSON.stringify(original), operationId: 'first' });
  assert.deepEqual(data, original);
});

test('invalid data fails before allocating an operation ID', () => {
  let calls = 0;
  assert.throws(() => prepareVoyageSave({ ...data, journals: null }, snapshot, undefined,
    () => ++calls), { name: 'TypeError', message: 'Invalid voyage data' });
  assert.equal(calls, 0);
});

test('only an exact retry reuses the ID, without changing the pending request', () => {
  let calls = 0;
  const makeId = () => 'id-' + ++calls;
  const first = prepareVoyageSave(data, snapshot, undefined, makeId);
  Object.freeze(first.retry);
  const same = prepareVoyageSave(structuredClone(data), snapshot, first.retry, makeId);
  assert.deepEqual(same, first);
  assert.equal(calls, 1);
  const edited = prepareVoyageSave({ ...data, present: '海' }, snapshot, first.retry, makeId);
  assert.equal(edited.plan.operationId, 'id-2');
  assert.equal(edited.retry.operationId, 'id-2');
  const reordered = prepareVoyageSave({ step: data.step, ...data }, snapshot, first.retry, makeId);
  assert.equal(reordered.plan.operationId, 'id-3');
});
