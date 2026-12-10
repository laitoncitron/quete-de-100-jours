import { dateForDay } from './model.js';

export function councilPeriod(number) {
  if (!Number.isInteger(number) || number < 1 || number > 14) return null;
  const firstDay = 2 + (number - 1) * 7;
  return { number, opensOnDay: firstDay - 1, firstDay, lastDay: firstDay + 6 };
}

export function councilForJournalDay(day) {
  if (!Number.isInteger(day) || day < 2 || day > 99) return null;
  return councilPeriod(Math.floor((day - 2) / 7) + 1);
}

export function canOpenCouncil(number, currentDay) {
  const period = councilPeriod(number);
  return period !== null && Number.isInteger(currentDay) && currentDay >= period.opensOnDay;
}

export function previousCouncilWeek(number, departedOn, journals, confirmedQuests) {
  if (!councilPeriod(number) || number === 1 || !departedOn) return null;
  const period = councilPeriod(number - 1);
  const entries = [];

  for (let day = period.firstDay; day <= period.lastDay; day++) {
    const date = dateForDay(departedOn, day);
    const record = journals?.[date];
    if (record?.morning || record?.evening) {
      entries.push({ day, date, morning: record.morning, evening: record.evening });
    }
  }

  return { period, quests: (confirmedQuests ?? []).filter(quest => quest.trim()), entries };
}
