import { isCalendarDate, isReadableVoyage, localDate, voyageDay } from './model.js';

export const firstPortDay = 29;
const lastEditableDay = 49;
export const firstPortFields = ['whereAmI', 'growing', 'found', 'supply', 'leaveAtPort', 'seaName'];

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);

export class UneditablePortError extends TypeError {}

export function hasReadableFirstPort(data) {
  if (!Object.hasOwn(data, 'ports')) return true;
  if (!isRecord(data.ports)) return false;
  if (!Object.hasOwn(data.ports, firstPortDay)) return true;
  const record = data.ports[firstPortDay];
  return isRecord(record) &&
    firstPortFields.every(key => record[key] == null || typeof record[key] === 'string') &&
    (!Object.hasOwn(record, 'savedOn') || isCalendarDate(record.savedOn));
}

export function canEditFirstPort(departedOn, today = localDate()) {
  if (!isCalendarDate(departedOn) || !isCalendarDate(today)) return false;
  const day = voyageDay(departedOn, today);
  return day >= firstPortDay && day <= lastEditableDay;
}

// The caller must check the current voyage and generation before committing this replacement.
export function withFirstPort(data, { changes = {}, today = localDate() } = {}) {
  if (!hasReadableFirstPort(data)) throw new UneditablePortError('Existing port data cannot be preserved');
  if (!isReadableVoyage(data) || !canEditFirstPort(data.departedOn, today) || !isRecord(changes) ||
      !Object.entries(changes).every(([key, value]) =>
        firstPortFields.includes(key) && typeof value === 'string')) {
    throw new TypeError('Invalid or uneditable first port');
  }
  const ports = data.ports ?? {};
  const previous = ports[firstPortDay] ?? {};
  return {
    ...data,
    ports: {
      ...ports,
      [firstPortDay]: { ...previous, ...changes, savedOn: today }
    }
  };
}
