import assert from 'node:assert/strict';
import test from 'node:test';
import { buildPrompt } from '../app/prompt-builder.js';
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

test('P06 uses only the latest policy for the journal day, including an empty or missing council', () => {
  const withPolicy = { ...data, councils: { 2: { quests: ['第2週専用方針'] } } };
  const revised = { ...data, councils: { 2: { quests: ['再編集した方針'] } } };
  const empty = { ...data, councils: { 2: { quests: [] } } };
  assert.match(buildPrompt('P06', withPolicy, { day: 8 }), /第1週/);
  for (const day of [9, 10, 15]) {
    assert.match(buildPrompt('P06', withPolicy, { day }), /第2週専用方針/);
    assert.match(buildPrompt('P06', revised, { day }), /再編集した方針/);
    for (const voyage of [data, withPolicy, revised, empty]) {
      assert.doesNotMatch(buildPrompt('P06', voyage, { day }), /第1週/);
    }
    for (const voyage of [data, empty]) {
      assert.match(buildPrompt('P06', voyage, { day }), /今週、大切にしたいこと：[^\n]*\n+未記入/);
    }
  }
});

test('council saves reject incompatible existing values before replacing any fields', () => {
  for (const stored of [
    { reflection: { unknown: 'retain' }, quests: [null, 'B'], future: true },
    { reflection: null }, { quests: ['1', '2', '3', '4'] },
    { quests: [null, 'B'] }
  ]) {
    const invalid = { ...snapshot, voyages: [{ ...voyage, data: { ...data, councils: { 2: stored } } }] };
    const original = structuredClone(invalid);
    assert.throws(() => prepareCouncilSave(invalid, request), /cannot be preserved/);
    assert.deepEqual(invalid, original);
  }
});

test('preserve omitted fields on an existing council and confirm a new blank council', () => {
  const newVoyage = { ...voyage, data: { ...data, councils: {} } };
  const blank = { ...request, reflection: undefined, quests: undefined };
  const edited = prepareCouncilSave(snapshot, { ...blank, reflection: '振り返り' }).replacement.data;
  assert.deepEqual(edited.councils[2], { future: [null, '保持'], reflection: '振り返り' });
  const created = prepareCouncilSave({ ...snapshot, voyages: [newVoyage] }, blank).replacement.data;
  assert.deepEqual(created.councils[2], { reflection: '', quests: [] });
});

test('P06 omits whitespace-only and unreadable council policies', () => {
  for (const record of [{ quests: [' ', '\t'] }, { reflection: null, quests: ['読み取り不能な会議'] }]) {
    const prompt = buildPrompt('P06', { ...data, councils: { 2: record } }, { day: 15 });
    assert.match(prompt, /今週、大切にしたいこと：\n未記入/);
    assert.doesNotMatch(prompt, /読み取り不能な会議/);
  }
});

test('all 14 periods use consecutive journal days and every later council rejects early saves', async () => {
  const { councilPeriod, councilForJournalDay } = await import('../app/council.js');
  const { dateForDay, journalAvailable } = await import('../app/model.js');
  const departed = data.departedOn;
  for (let number = 1; number <= 14; number++) {
    const firstDay = 2 + (number - 1) * 7;
    const period = councilPeriod(number);
    assert.equal(period.opensOnDay, firstDay - 1);
    for (let day = firstDay; day < firstDay + 7; day++) {
      assert.deepEqual(councilForJournalDay(day), period);
      assert.equal(journalAvailable(departed, day, dateForDay(departed, day - 1), 99), false);
      assert.equal(journalAvailable(departed, day, dateForDay(departed, day), 99), true);
    }
    if (number === 1) continue;
    const values = { ...request, number, today: dateForDay(departed, firstDay - 2) };
    assert.throws(() => prepareCouncilSave(snapshot, values), /Invalid/);
    const { replacement } = prepareCouncilSave(snapshot, { ...values, today: dateForDay(departed, firstDay - 1) });
    assert.deepEqual(confirmedQuestsForJournal(replacement.data, firstDay + 6), request.quests);
    for (const [key, existing] of Object.entries(data.councils)) {
      if (Number(key) !== number) assert.deepEqual(replacement.data.councils[key], existing);
    }
  }
  for (const day of [1, 100]) {
    assert.equal(councilForJournalDay(day), null);
    assert.equal(journalAvailable(departed, day, dateForDay(departed, day), 99), false);
  }
});
