import assert from 'node:assert/strict';
import test from 'node:test';
import { confirmedQuestsForJournal, prepareCouncilSave } from '../app/voyage-council-transaction.js';
import { createVoyageStore, VoyageStoreConflict } from '../app/voyage-store.js';

const data = { version: 1, step: 'map', departedOn: '2026-12-07', islands: {},
  names: { adventurer: '架空', fairy: '架空' }, destination: { name: '架空' },
  week: { quests: ['第1週'] }, journals: { '2026-12-08': { gift: '保持' } },
  councils: { 2: { future: [null, '保持'] }, 3: { future: true } } };
const voyage = { id: 'current', data };
const snapshot = { currentId: voyage.id, generation: 3, voyages: [voyage], verificationPending: false };
const request = { voyageId: voyage.id, number: 2, reflection: '架空', quests: ['第2週'],
  operationId: 'council', today: '2026-12-14' };

test('DAY 8 opens council 2; committed policy is scoped to days 9–15', async () => {
  assert.throws(() => prepareCouncilSave(snapshot, { ...request, today: '2026-12-13' }), /Invalid/);
  assert.deepEqual(confirmedQuestsForJournal(data, 9), []);
  let state = { ...snapshot, pending: null, applied: [] };
  const store = createVoyageStore(async (_mode, action) =>
    action(structuredClone(state), next => { state = structuredClone(next); }));
  const plan = prepareCouncilSave(await store.read(), request);
  assert.equal(await store.commit(plan), 'applied');
  const saved = (await store.read()).voyages[0].data;
  assert.deepEqual(saved.journals, data.journals);
  assert.deepEqual(saved.councils[2], { ...data.councils[2], reflection: '架空', quests: ['第2週'] });
  assert.deepEqual(saved.councils[3], data.councils[3]);
  for (const [day, expected] of [[8, ['第1週']], [9, ['第2週']], [15, ['第2週']], [16, []]]) {
    assert.deepEqual(confirmedQuestsForJournal(saved, day), expected);
  }
  await assert.rejects(store.commit({ ...plan, operationId: 'stale' }), VoyageStoreConflict);
});

test('empty council inputs are valid; malformed records and a different active voyage are refused', () => {
  const chosen = prepareCouncilSave(snapshot, { ...request, reflection: '', quests: [] });
  assert.deepEqual(chosen.replacement.data.councils[2].quests, []);
  assert.throws(() => prepareCouncilSave({ ...snapshot, currentId: 'other' }, request), /checked/);
  assert.throws(() => prepareCouncilSave({ ...snapshot,
    voyages: [{ ...voyage, data: { ...data, councils: { 2: 'unrecognized' } } }] }, request), /cannot be preserved/);
});
