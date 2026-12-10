import assert from 'node:assert/strict';
import test from 'node:test';
import { councilPeriod, councilForJournalDay, canOpenCouncil } from '../app/council.js';

test('Each council opens the day before its seven journal days', () => {
  for (let number = 1; number <= 14; number++) {
    const firstDay = 2 + (number - 1) * 7;
    const period = { number, firstDay, lastDay: firstDay + 6, opensOnDay: firstDay - 1 };
    assert.deepEqual(councilPeriod(number), period);
    for (let day = firstDay; day <= period.lastDay; day++) {
      assert.deepEqual(councilForJournalDay(day), period);
    }
    assert.equal(canOpenCouncil(number, firstDay - 2), false);
    assert.equal(canOpenCouncil(number, firstDay - 1), true);
    assert.equal(canOpenCouncil(number, period.lastDay + 1), true);
  }
});

test('Out-of-range days and council numbers do not resolve', () => {
  for (const day of [0, 1, 100, 9.5, '9']) assert.equal(councilForJournalDay(day), null);
  for (const number of [0, 15, 2.5, '2']) {
    assert.equal(councilPeriod(number), null);
    assert.equal(canOpenCouncil(number, 99), false);
  }
});
