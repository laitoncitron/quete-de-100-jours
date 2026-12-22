import test from 'node:test';
import assert from 'node:assert/strict';
import { firstPortCopyText, firstPortSections } from '../app/port-content.js';
import { firstPortFields } from '../app/voyage-port-transaction.js';

const dates = { departedOn: '2026-12-07', copiedOn: '2027-01-25' };

test('copy uses the six confirmed fields in screen order and preserves exact text', () => {
  assert.deepEqual(firstPortSections.flatMap(section => section.fields.map(field => field.key)), firstPortFields);
  const values = { seaName: '  海 🌊\n航跡 ', growing: ' 小さな芽 ', whereAmI: '  ', found: null, unknown: '対象外' };
  const text = firstPortCopyText({ ...dates, values, savedOn: '2027-01-05' });
  assert.equal(text, [
    'FIRST PORT／最初の寄港地\n節目：2027-01-04（DAY29）\n対象期間：第1〜4週（DAY2〜29）\n保存日：2027-01-05\nコピー日：2027-01-25',
    '小さな芽は、何に育った？\n 小さな芽 ',
    'ここまでの4週間の旅。どんな旅でしたか？ 名前をつけるとしたら、どんな名前をつけますか？\n  海 🌊\n航跡 '
  ].join('\n\n'));
});

test('blank notes produce no copy and a draft has no inferred save date', () => {
  assert.equal(firstPortCopyText({ ...dates, values: { whereAmI: '  ' } }), '');
  const draft = firstPortCopyText({ ...dates, values: { whereAmI: '架空' }, draft: true });
  assert.equal(draft.includes('保存日'), false);
  assert.match(draft, /下書き（未保存）/);
});

test('invalid date cannot masquerade as a saved date', () => {
  assert.throws(() => firstPortCopyText({ ...dates, savedOn: '2027-02-30', values: { whereAmI: '架空' } }), TypeError);
});
