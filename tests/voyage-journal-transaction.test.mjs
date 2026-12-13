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
