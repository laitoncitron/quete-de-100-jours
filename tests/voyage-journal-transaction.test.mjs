import assert from 'node:assert/strict';
import test from 'node:test';
import { prepareJournalSave } from '../app/voyage-journal-transaction.js';

const date = '2026-12-12';
const old = { version: 1, step: 'preparation', islands: {}, journals: {
  [date]: { evening: { title: '架空' }, gift: '保持' },
  '2026-12-11': { morning: { wish: '別日' } }
}, future: { field: ['保持'] } };
const snap = { currentId: 'current', generation: 4, verificationPending: false,
  voyages: [{ id: 'current', data: old }] };
const request = { voyageId: 'current', date, section: 'morning', value: { wish: '一言' }, operationId: 'save' };

test('journal transaction keeps other sections, other days, and unknown fields intact', () => {
  const plan = prepareJournalSave(snap, request);
  assert.equal(plan.expectedGeneration, 4);
  assert.deepEqual(plan.replacement.data, { ...old, journals: {
    ...old.journals, [date]: { ...old.journals[date], morning: { wish: '一言' } }
  } });
  assert.equal(old.journals[date].morning, undefined);
});

test('journal transaction rejects a changed or protected voyage, invalid dates, and invalid content', () => {
  assert.throws(() => prepareJournalSave({ ...snap, currentId: 'another' }, request), /checked/);
  assert.throws(() => prepareJournalSave({ ...snap, verificationPending: true }, request), /checked/);
  assert.throws(() => prepareJournalSave(snap, { ...request, date: '2026-02-30' }), /contents/);
  assert.throws(() => prepareJournalSave(snap, { ...request, value: { wish: 4 } }), /contents/);
});

test('known fields can change but unknown fields inside both journal sections survive', () => {
  const data = structuredClone(old);
  data.journals[date].morning = { wish: '以前', future: { values: [null, 3] } };
  data.journals[date].evening.future = ['保持'];
  const base = { ...snap, voyages: [{ id: snap.currentId, data }] };
  const morning = prepareJournalSave(base, request).replacement.data;
  const evening = prepareJournalSave({ ...base, voyages: [{ id: snap.currentId, data: morning }] },
    { ...request, section: 'evening', value: { title: '更新' } }).replacement.data;
  assert.deepEqual(evening.journals[date].morning, { wish: '一言', future: { values: [null, 3] } });
  assert.deepEqual(evening.journals[date].evening, { title: '更新', future: ['保持'] });
  assert.throws(() => prepareJournalSave(base, { ...request, value: { future: '上書き' } }), TypeError);
});

test('journal form changes preserve normalized-but-untouched fields and reset only edited quest checks', async () => {
  const { journalFormChanges, withJournal } = await import('../app/model.js');
  const morning = { wish: null, quests: [null, '架空', null] };
  const previous = { wish: '', quests: ['', '架空', ''], present: '' };
  const changed = journalFormChanges(morning, previous, { ...previous, wish: '変更' });
  assert.deepEqual(changed, { wish: '変更' });
  const voyage = { ...old, journals: { [date]: { morning, evening: { checked: [null, '架空', null] }, gift: '保持' } } };
  const edited = journalFormChanges(morning, previous, { ...previous, quests: ['', '', ''] });
  assert.deepEqual(edited.quests, [null, '', null]);
  const result = withJournal(voyage, date, 'morning', edited).journals[date];
  assert.deepEqual(result.evening.checked, [null, '', null]);
  assert.equal(result.morning.wish, null);
  assert.equal(result.gift, '保持');
});
