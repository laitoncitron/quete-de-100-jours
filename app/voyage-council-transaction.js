import { canOpenCouncil, councilForJournalDay } from './council.js';
import { isReadableVoyage, localDate, voyageDay } from './model.js';

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const areQuests = value => Array.isArray(value) && value.length <= 3 &&
  value.every(quest => typeof quest === 'string');

export class UneditableCouncilError extends TypeError {}

export function hasEditableSecondCouncil(data) {
  if (!Object.hasOwn(data, 'councils')) return true;
  const { councils } = data;
  if (!isRecord(councils)) return false;
  if (!Object.hasOwn(councils, 2)) return true;
  const record = councils[2];
  return isRecord(record) &&
    (!Object.hasOwn(record, 'reflection') || typeof record.reflection === 'string') &&
    (!Object.hasOwn(record, 'quests') || areQuests(record.quests));
}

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
      (reflection !== undefined && typeof reflection !== 'string') ||
      (quests !== undefined && !areQuests(quests))) {
    throw new TypeError('Invalid council save');
  }

  const councils = Object.hasOwn(data, 'councils') ? data.councils : {};
  if (!hasEditableSecondCouncil(data)) {
    throw new UneditableCouncilError('Existing council data cannot be preserved');
  }
  const previous = councils[number] ?? { reflection: '', quests: [] };
  return { ...data, councils: {
    ...councils, [number]: {
      ...previous,
      ...(reflection === undefined ? {} : { reflection }),
      ...(quests === undefined ? {} : { quests: [...quests] })
    }
  } };
}

export function confirmedQuestsForJournal(voyage, day) {
  const period = councilForJournalDay(day);
  if (!period) return [];
  if (period.number === 1) return (voyage.week?.quests ?? []).filter(quest => quest.trim());
  if (period.number === 2 && !hasEditableSecondCouncil(voyage)) return [];
  const quests = voyage.councils?.[period.number]?.quests;
  return areQuests(quests) ? quests.filter(quest => quest.trim()) : [];
}
