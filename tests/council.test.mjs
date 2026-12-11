import assert from 'node:assert/strict';
import test from 'node:test';
import { buildPrompt } from '../app/prompt-builder.js';
import { routeFormats } from '../app/prompts.js';
import { councilPeriod, councilForJournalDay, canOpenCouncil, previousCouncilWeek } from '../app/council.js';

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

test('P08 uses the requested council period and draft quests', () => {
  const voyage = { departedOn: '2026-12-07', islands: {}, week: { quests: ['前週の方針'] } };
  for (const format of Object.keys(routeFormats)) {
    const options = { format, week: ['朝の散歩', '', '波を眺める'] };
    const second = buildPrompt('P08', voyage, { ...options, councilNumber: 2 });
    assert.match(second, /航路会議：2 \/ 14\n期間：2026-12-15 ～ 2026-12-21\n航海日数：DAY 9 ～ 15/);
    assert.match(second, /- 朝の散歩\n- 波を眺める/);
    assert.ok(!second.includes('前週の方針'));
    assert.ok(second.includes(routeFormats[format]));
    assert.equal(buildPrompt('P08', voyage, options), buildPrompt('P08', voyage, { ...options, councilNumber: 1 }));
  }
  assert.match(buildPrompt('P08', voyage, { councilNumber: 14, week: [] }), /航海日数：DAY 93 ～ 99/);
  assert.ok(!buildPrompt('P08', voyage, { councilNumber: 2 }).includes('前週の方針'));
  assert.ok(buildPrompt('P08', voyage).includes('前週の方針'));
  assert.throws(() => buildPrompt('P08', voyage, { councilNumber: 15 }), RangeError);
});

test('Previous week uses only recorded journals in the preceding period', () => {
  const morning = Object.freeze({ wish: '  朝の記録  ' });
  const evening = Object.freeze({ title: '週末' });
  const journals = Object.freeze({
    '2026-12-08': Object.freeze({ morning }),
    '2026-12-09': Object.freeze({ gift: '贈り物のみ' }),
    '2026-12-14': Object.freeze({ evening }),
    '2026-12-15': Object.freeze({ morning })
  });
  const quests = Object.freeze(['  散歩する  ', '　', '読書する']);
  const week = previousCouncilWeek(2, '2026-12-07', journals, quests);
  assert.deepEqual(week.period, councilPeriod(1));
  assert.deepEqual(week.quests, ['  散歩する  ', '読書する']);
  assert.deepEqual(week.entries, [
    { day: 2, date: '2026-12-08', morning, evening: undefined },
    { day: 8, date: '2026-12-14', morning: undefined, evening }
  ]);
  assert.deepEqual(previousCouncilWeek(14, '2026-12-07'), {
    period: councilPeriod(13), quests: [], entries: []
  });
  assert.equal(previousCouncilWeek(1, '2026-12-07', journals, quests), null);
  assert.equal(previousCouncilWeek(15, '2026-12-07', journals, quests), null);
});
