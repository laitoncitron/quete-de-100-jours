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

export function journalAvailable(departedOn, day, today = localDate()) {
  return day >= 2 && day <= lastJournalDay && dateForDay(departedOn, day) <= today;
}

function emptyVoyage(step = 'intro') {
  return { version: 1, step, islands: {}, journals: {} };
}

export function readVoyage(storage) {
  const raw = storage.getItem(storageKey);
  if (raw === null) return emptyVoyage();
  const voyage = JSON.parse(raw);
  if (voyage?.version !== 1 || !voyage.islands || !voyage.journals) {
    throw new Error('Unsupported voyage data');
  }
  return voyage;
}

export function restartVoyage(storage) {
  const next = emptyVoyage('preparation');
  storage.setItem(storageKey, JSON.stringify(next));
  return next;
}

export function updateVoyage(storage, update) {
  const next = update(readVoyage(storage));
  storage.setItem(storageKey, JSON.stringify(next));
  return next;
}

export function withJournal(voyage, date, section, value) {
  return {
    ...voyage,
    journals: {
      ...voyage.journals,
      [date]: { ...voyage.journals[date], [section]: value }
    }
  };
}
