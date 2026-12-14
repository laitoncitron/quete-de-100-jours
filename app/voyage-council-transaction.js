import { canOpenCouncil, councilForJournalDay } from './council.js';
import { isReadableVoyage, localDate, voyageDay } from './model.js';

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const areQuests = value => Array.isArray(value) && value.length <= 3 &&
  value.every(quest => typeof quest === 'string');

export function prepareCouncilSave(snapshot, { voyageId, number, reflection, quests, operationId, today = localDate() }) {
  if (snapshot.verificationPending || !voyageId || voyageId !== snapshot.currentId) {
    throw new Error('The current voyage must be checked before saving');
  }
  const voyage = snapshot.voyages.find(record => record.id === voyageId);
  if (!voyage) throw new TypeError('Invalid council save');
  const data = withSecondCouncil(voyage.data, { number, reflection, quests, today });
  return { operationId, expectedGeneration: snapshot.generation, additions: [],
    replacement: { id: voyageId, data } };
}

export function withSecondCouncil(data, { number, reflection, quests, today = localDate() }) {
  if (!isReadableVoyage(data) || !data.departedOn ||
      number !== 2 || !canOpenCouncil(number, voyageDay(data.departedOn, today)) ||
      typeof reflection !== 'string' || !areQuests(quests)) {
    throw new TypeError('Invalid council save');
  }

  const councils = Object.hasOwn(data, 'councils') ? data.councils : {};
  if (!isRecord(councils) || (Object.hasOwn(councils, number) && !isRecord(councils[number]))) {
    throw new TypeError('Existing council data cannot be preserved');
  }
  return { ...data, councils: {
    ...councils, [number]: { ...councils[number], reflection, quests: [...quests] }
  } };
}

export function confirmedQuestsForJournal(voyage, day) {
  const period = councilForJournalDay(day);
  if (!period) return [];
  if (period.number === 1) return voyage.week?.quests ?? [];
  const quests = voyage.councils?.[period.number]?.quests;
  return areQuests(quests) ? quests : [];
}
