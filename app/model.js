export const storageKey = 'quete-de-100-jours';
export const lastJournalDay = 8;

export function localDate(now = new Date()) {
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map(part => String(part).padStart(2, '0')).join('-');
}

const dayMillis = 86400000;

// Treat date strings as calendar dates so daylight saving never changes the day count.
export function dateForDay(departedOn, day) {
  return new Date(Date.parse(departedOn) + (day - 1) * dayMillis).toISOString().slice(0, 10);
}

export function voyageDay(departedOn, today = localDate()) {
  return Math.min(100, Math.max(1, (Date.parse(today) - Date.parse(departedOn)) / dayMillis + 1));
}

export function journalAvailable(departedOn, day, today = localDate(), lastDay = lastJournalDay) {
  return day >= 2 && day <= lastDay && dateForDay(departedOn, day) <= today;
}

function emptyVoyage(step = 'intro') {
  return { version: 1, step, islands: {}, journals: {} };
}

const preparationSteps = ['intro', 'preparation', 'islands', 'present', 'destination'];
const namedSteps = ['names', 'toast', 'rules', 'oath'];
const departedSteps = ['departed', 'council', 'goodnight', 'map'];
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);

export function isCalendarDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

const isText = value => typeof value === 'string';
const isTextList = value => Array.isArray(value) && value.every(item => item == null || isText(item));
const optionalText = (record, keys) => keys.every(key => record[key] == null || isText(record[key]));

function isJournalForm(value, textFields, listField) {
  return value == null || (isRecord(value) && optionalText(value, textFields) &&
    (value[listField] == null || isTextList(value[listField])) &&
    ['body', 'mind'].every(key => value[key] == null || Number.isFinite(value[key])));
}

function isJournalRecord(record) {
  return isRecord(record) && optionalText(record, ['gift']) &&
    (record.morningRulesSeen == null || typeof record.morningRulesSeen === 'boolean') &&
    isJournalForm(record.morning, ['present', 'wish', 'priority'], 'quests') &&
    isJournalForm(record.evening, ['title', 'notes', 'treasure', 'memory'], 'checked');
}

export function isReadableVoyage(voyage) {
  if (voyage?.version !== 1 || !isRecord(voyage.islands) || !isRecord(voyage.journals)) return false;
  if (!Object.entries(voyage.journals).every(([date, record]) => isCalendarDate(date) && isJournalRecord(record))) return false;
  const { step, destination, names, departedOn, week, rules } = voyage;
  if (week != null && (!isRecord(week) || (week.quests != null &&
    (!Array.isArray(week.quests) || !week.quests.every(isText))))) return false;
  if (rules != null && (!Array.isArray(rules) || !rules.every(rule => Array.isArray(rule) && isText(rule[0]) && (rule[1] == null || isText(rule[1]))))) return false;
  if (!optionalText(voyage, ['present']) || !Object.values(voyage.islands).every(value => value == null || isText(value))) return false;
  if (destination != null && (!isRecord(destination) || !optionalText(destination, ['name', 'tagline', 'future', 'why']))) return false;
  if (names != null && (!isRecord(names) || !optionalText(names, ['adventurer', 'fairy']))) return false;
  if (preparationSteps.includes(step)) return departedOn == null || isCalendarDate(departedOn);
  if (!isRecord(destination) || !isRecord(names) ||
    typeof destination.name !== 'string' || typeof names.adventurer !== 'string' ||
    typeof names.fairy !== 'string') return false;
  if (namedSteps.includes(step)) return departedOn == null || isCalendarDate(departedOn);
  return departedSteps.includes(step) && isCalendarDate(departedOn);
}

export class VoyageReadError extends Error {}

export function readVoyage(storage) {
  try {
    const raw = storage.getItem(storageKey);
    if (raw === null) return emptyVoyage();
    const voyage = JSON.parse(raw);
    if (!isReadableVoyage(voyage)) throw new Error('Unsupported voyage data');
    return voyage;
  } catch (cause) {
    throw new VoyageReadError(cause.message, { cause });
  }
}

export function restartVoyage(storage) {
  readVoyage(storage);
  const next = emptyVoyage('preparation');
  storage.setItem(storageKey, JSON.stringify(next));
  return next;
}

export function updateVoyage(storage, update) {
  const next = update(readVoyage(storage));
  storage.setItem(storageKey, JSON.stringify(next));
  return next;
}

const journalEditableFields = {
  morning: new Set(['body', 'mind', 'present', 'wish', 'quests', 'priority']),
  evening: new Set(['body', 'mind', 'checked', 'notes', 'treasure', 'memory', 'title'])
};

export function journalFormChanges(stored, baseline, displayed) {
  const changes = {};
  for (const [key, value] of Object.entries(displayed)) {
    if (Array.isArray(value)) {
      const edits = value.flatMap((item, index) => item === baseline[key][index] ? [] : [[index, item]]);
      if (!edits.length) continue;
      const next = [...(stored?.[key] ?? [])];
      for (const [index, item] of edits) {
        while (next.length < index) next.push(null);
        next[index] = item;
      }
      changes[key] = next;
    } else if (value !== baseline[key]) {
      changes[key] = value;
    }
  }
  return changes;
}

export function withJournal(voyage, date, section, value) {
  const day = voyage.journals[date];
  if (section === 'morning' || section === 'evening') {
    if (!isRecord(value) || (day?.[section] != null && !isRecord(day[section])) ||
        Object.keys(value).some(key => !journalEditableFields[section].has(key))) {
      throw new TypeError('Invalid journal section');
    }
    value = { ...day?.[section], ...value };
  }
  const nextDay = { ...day, [section]: value };
  if (section === 'morning' && Array.isArray(day?.evening?.checked)) {
    const checked = day.evening.checked.map((item, index) =>
      item && day.morning?.quests?.[index] !== value.quests?.[index] ? '' : item);
    if (checked.some((item, index) => item !== day.evening.checked[index])) {
      nextDay.evening = { ...day.evening, checked };
    }
  }
  return {
    ...voyage,
    journals: {
      ...voyage.journals,
      [date]: nextDay
    }
  };
}
