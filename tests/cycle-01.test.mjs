import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dateForDay, journalAvailable, localDate, readVoyage, restartVoyage, storageKey, updateVoyage, voyageDay, withJournal } from '../app/model.js';
import { buildPrompt } from '../app/prompt-builder.js';
import { routeFormats } from '../app/prompts.js';

test('航海日数は端末の暦日を使い、欠航日や夏時間でずれない', () => {
  assert.equal(localDate(new Date(2026, 11, 7, 23, 59)), '2026-12-07');
  assert.equal(localDate(new Date(2026, 11, 8, 0, 0)), '2026-12-08');
  assert.equal(dateForDay('2026-12-31', 2), '2027-01-01');
  assert.equal(dateForDay('2028-02-28', 2), '2028-02-29');
  assert.equal(voyageDay('2026-03-07', '2026-03-09'), 3);
  assert.equal(voyageDay('2026-10-31', '2026-11-02'), 3);
  assert.equal(voyageDay('2026-12-07', '2026-12-06'), 1);
  assert.equal(voyageDay('2026-12-07', '2027-12-07'), 100);
  assert.equal(journalAvailable('2026-12-07', 1, '2026-12-07'), false);
  assert.equal(journalAvailable('2026-12-07', 2, '2026-12-07'), false);
  assert.equal(journalAvailable('2026-12-07', 8, '2026-12-14'), true);
  assert.equal(journalAvailable('2026-12-07', 9, '2026-12-15'), false);
});

test('朝・夜・贈り物の更新と再読込は、他の日付や将来の項目を保持する', () => {
  let raw = null;
  const storage = { getItem: () => raw, setItem: (_, value) => { raw = value; } };
  const day2 = '2026-12-08';
  const day3 = '2026-12-09';
  const original = { ...readVoyage(storage), futureField: '保持' };
  updateVoyage(storage, () => original);
  updateVoyage(storage, value => withJournal(value, day2, 'morning', { body: 7 }));
  updateVoyage(storage, value => withJournal(value, day3, 'morning', { body: 9 }));
  updateVoyage(storage, value => withJournal(value, day2, 'evening', { title: '波' }));
  updateVoyage(storage, value => withJournal(value, day2, 'gift', '静かな朝'));
  updateVoyage(storage, value => withJournal(value, day2, 'evening', { title: '潮' }));
  const persisted = readVoyage(storage);
  assert.deepEqual(persisted.journals, {
    [day2]: { morning: { body: 7 }, evening: { title: '潮' }, gift: '静かな朝' },
    [day3]: { morning: { body: 9 } }
  });
  assert.equal(persisted.futureField, '保持');
  const fail = { ...storage, setItem: () => { throw new Error('QuotaExceeded'); } };
  assert.throws(() => updateVoyage(fail, value => withJournal(value, day2, 'gift', '失敗')), /QuotaExceeded/);
  assert.deepEqual(readVoyage(storage), persisted);
  assert.throws(() => readVoyage({ getItem: () => '{"version":2}' }), /Unsupported/);
});

test('新しい航海は現在の航海だけを初期化し、再読み込み後も案内から再開する', () => {
  const records = new Map([['other-app', '保持'], ['treasure', '保持']]);
  const storage = {
    getItem: key => records.get(key) ?? null,
    setItem: (key, value) => records.set(key, value)
  };
  const original = updateVoyage(storage, value => ({
    ...value,
    step: 'map',
    departedOn: '2026-12-07',
    destination: { name: '架空の島' },
    names: { adventurer: '冒険者', fairy: '妖精' },
    islands: { 0: '海辺' },
    journals: { '2026-12-08': { gift: '記録' } }
  }));
  const blocked = { ...storage, setItem: () => { throw new Error('保存不可'); } };
  assert.throws(() => restartVoyage(blocked), /保存不可/);
  assert.deepEqual(readVoyage(storage), original);

  const fresh = { version: 1, step: 'preparation', islands: {}, journals: {} };
  assert.deepEqual(restartVoyage(storage), fresh);
  assert.deepEqual(readVoyage(storage), fresh);
  assert.deepEqual(records, new Map([
    ['other-app', '保持'],
    ['treasure', '保持'],
    [storageKey, JSON.stringify(fresh)]
  ]));

  updateVoyage(storage, value => ({ ...value, step: 'islands', islands: { 0: '新しい記録' } }));
  assert.deepEqual(readVoyage(storage), { ...fresh, step: 'islands', islands: { 0: '新しい記録' } });
});

test('登録済みプロンプトに対応する記録と形式を差し込む', () => {
  const voyage = {
    departedOn: '2026-12-07',
    islands: { 0: '海辺' },
    present: '旅を準備中',
    destination: { name: '碧の島', future: '海を見る', why: '静かな時間' },
    names: { fairy: 'ソワ', adventurer: 'れも' },
    week: { quests: ['散歩', '', '読書'] },
    journals: {
      '2026-12-08': {
        morning: { wish: '満足感', quests: ['散歩', '', '読書'] },
        evening: { title: '波の音', checked: ['散歩', '', '古いクエスト'] },
        gift: '例文'
      }
    }
  };
  const ids = ['P01','P02','P03','P04','P05','P06','P07','P08','fairy','week'];
  for (const id of ids) {
    const text = buildPrompt(id, voyage, { day: 2, island: 0, format: 'PC壁紙' });
    assert.doesNotMatch(text, /\{[^}]+\}|［[^］]+］/);
  }
  assert.match(buildPrompt('P02', voyage, { island: 0 }), /住まい・習慣/);
  assert.match(buildPrompt('P04', voyage), /暮らし：海辺/);
  assert.doesNotMatch(buildPrompt('P05', voyage), /静かな時間|## 旅のキャッチコピー/);
  assert.match(buildPrompt('P06', voyage, { day: 2 }), /満足感/);
  const evening = buildPrompt('P07', voyage, { day: 2 });
  assert.match(evening, /散歩（取り組んだ）/);
  assert.match(evening, /読書（未チェック）/);
  assert.doesNotMatch(evening, /例文|古いクエスト/);
  assert.match(buildPrompt('fairy', voyage), /出航日：2026-12-07/);
  for (const format of Object.keys(routeFormats)) {
    const route = buildPrompt('P08', voyage, { format });
    assert.ok(route.includes(routeFormats[format]));
    assert.match(route, /2026-12-08 ～ 2026-12-14/);
    assert.match(route, /#78AABF/);
    assert.doesNotMatch(route, /旅のキャッチコピー：/);
  }
  voyage.destination.tagline = '波とともに {そのまま}';
  assert.match(buildPrompt('P08', voyage, { format: 'PC壁紙' }), /波とともに \{そのまま\}/);
});

test('更新や初期化の直前に読み込めない原本は書き換えない', () => {
  const valid = { version: 1, step: 'preparation', islands: {}, journals: {} };
  const invalid = ['', '{', 'null', JSON.stringify({ ...valid, version: 2 }),
    JSON.stringify({ ...valid, islands: [] }), JSON.stringify({ ...valid, journals: true }),
    JSON.stringify({ ...valid, step: 'unknown' }), JSON.stringify({ ...valid, step: 'map' }),
    JSON.stringify({ ...valid, journals: { '2026-02-30': {} } })];
  for (const raw of invalid) {
    let current = JSON.stringify(valid);
    let writes = 0;
    const storage = { getItem: () => current, setItem() { writes++; } };
    assert.deepEqual(readVoyage(storage), valid);
    current = raw;
    assert.throws(() => updateVoyage(storage, () => assert.fail('更新コールバックが実行された')));
    assert.throws(() => restartVoyage(storage));
    assert.equal(current, raw);
    assert.equal(writes, 0);
  }
  const inaccessible = { getItem() { throw new Error('読込不可'); }, setItem() { assert.fail('書き込まれた'); } };
  assert.throws(() => restartVoyage(inaccessible), /読込不可/);
  for (const step of ['intro', 'preparation', 'islands', 'present', 'destination']) {
    assert.equal(readVoyage({ getItem: () => JSON.stringify({ ...valid, step }) }).step, step);
  }
});

test('日誌やルールの既知項目が不正なら原本を保持する', () => {
  const valid = { version: 1, step: 'preparation', islands: {}, journals: {} };
  for (const fields of [
    { journals: { '2026-12-07': { morning: { quests: '不正' } } } },
    { journals: { '2026-12-07': { morning: { wish: 1 } } } },
    { journals: { '2026-12-07': { morning: '不正' } } },
    { journals: { '2026-12-07': { gift: {} } } },
    { rules: [[1, '不正']] }
  ]) {
    const raw = JSON.stringify({ ...valid, ...fields });
    const storage = { getItem: () => raw, setItem: () => assert.fail('原本が上書きされた') };
    assert.throws(() => readVoyage(storage));
    assert.throws(() => updateVoyage(storage, value => value));
    assert.throws(() => restartVoyage(storage));
  }
  const legitimate = { ...valid, rules: [['ルール', '']], journals: {
    '2026-12-07': { morning: { quests: ['', null], wish: '', unknown: 1 }, evening: { checked: [null, ''] }, gift: '' }
  } };
  assert.deepEqual(readVoyage({ getItem: () => JSON.stringify(legitimate) }), legitimate);
});

test('P07 omits quest section when quests are empty or whitespace-only (#31)', () => {
  const base = {
    departedOn: '2026-12-07',
    destination: { name: '碧の島', future: '海を見る', why: '静かな時間' },
    names: { fairy: 'ソワ', adventurer: 'れも' },
    islands: {}
  };
  const whitespaceOnly = buildPrompt('P07', {
    ...base,
    journals: {
      '2026-12-08': {
        morning: { quests: ['', '   ', ''] },
        evening: { notes: '静かな一日', treasure: '夕焼け' }
      }
    }
  }, { day: 2 });
  assert.doesNotMatch(whitespaceOnly, /### 今日のクエスト|- 今日のクエストとチェック結果/);
  assert.match(whitespaceOnly, /今日について、ひとこと。\n静かな一日/);
  assert.match(whitespaceOnly, /夕焼け/);

  const noMorning = buildPrompt('P07', { ...base, journals: {} }, { day: 2 });
  assert.doesNotMatch(noMorning, /### 今日のクエスト|- 今日のクエストとチェック結果/);

  const oneQuest = buildPrompt('P07', {
    ...base,
    journals: {
      '2026-12-08': {
        morning: { quests: ['散歩', '   ', ''] },
        evening: { checked: ['散歩', '', ''], notes: '一歩前進' }
      }
    }
  }, { day: 2 });
  assert.match(oneQuest, /### 今日のクエスト/);
  assert.match(oneQuest, /- 今日のクエストとチェック結果/);
  assert.match(oneQuest, /散歩（取り組んだ）/);
  assert.doesNotMatch(oneQuest, /未チェック/);
});
