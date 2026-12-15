import { isReadableVoyage, withJournal } from './model.js';

const sections = new Set(['morning', 'evening', 'gift', 'morningRulesSeen']);

export function prepareJournalSave(snapshot, { voyageId, date, section, value, operationId }) {
  if (snapshot.verificationPending || !voyageId || voyageId !== snapshot.currentId) {
    throw new Error('The current voyage must be checked before saving');
  }
  const voyage = snapshot.voyages.find(record => record.id === voyageId);
  if (!voyage || !isReadableVoyage(voyage.data) || !sections.has(section)) {
    throw new TypeError('Invalid journal save');
  }
  const data = withJournal(voyage.data, date, section, structuredClone(value));
  if (!isReadableVoyage(data)) throw new TypeError('Invalid journal contents');
  return { operationId, expectedGeneration: snapshot.generation, additions: [],
    replacement: { id: voyageId, data } };
}
