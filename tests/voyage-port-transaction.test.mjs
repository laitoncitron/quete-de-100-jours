import test from 'node:test';
import assert from 'node:assert/strict';
import { canEditFirstPort, hasReadableFirstPort, withFirstPort } from '../app/voyage-port-transaction.js';

const voyage = () => ({ version: 1, step: 'map', departedOn: '2026-12-07',
  islands: {}, journals: {}, destination: { name: '架空の島' },
  names: { adventurer: '架空', fairy: '架空' } });
const today = '2027-01-04';

test('first port is editable only on DAY 29 to 49 inclusive', () => {
  for (const [date, expected] of [['2027-01-03', false], [today, true],
    ['2027-01-24', true], ['2027-01-25', false], ['2027-02-30', false]]) {
    assert.equal(canEditFirstPort(voyage().departedOn, date), expected);
  }
});

test('visiting creates nothing and an explicit empty save creates a dated record', () => {
  const original = voyage();
  assert.equal(hasReadableFirstPort(original), true);
  assert.equal(Object.hasOwn(original, 'ports'), false);
  const result = withFirstPort(original, { today });
  assert.deepEqual(result.ports, { 29: { savedOn: today } });
  assert.equal(Object.hasOwn(original, 'ports'), false);
});

test('a partial edit preserves null, missing and unknown fields, other ports and diaries', () => {
  const original = { ...voyage(), ports: { 29: { growing: null, found: '元の記録',
    future: { keep: true } }, 50: { futureForm: ['別の港'] } } };
  original.journals['2026-12-08'] = { gift: '架空の贈り物' };
  const before = structuredClone(original);
  const result = withFirstPort(original, { today, changes: { found: '', seaName: '海 🌊\n航跡' } });
  assert.deepEqual(result.ports[29], { growing: null, found: '', future: { keep: true }, seaName: '海 🌊\n航跡', savedOn: today });
  assert.deepEqual(result.ports[50], original.ports[50]);
  assert.deepEqual(result.journals, original.journals);
  assert.deepEqual(original, before);
});

test('malformed target shapes, non-calendar save date and out-of-period writes are rejected', () => {
  for (const ports of [null, [], { 29: null }, { 29: { found: 7 } },
    { 29: { savedOn: null } }, { 29: { savedOn: '2027-02-29' } }]) {
    const data = { ...voyage(), ports };
    assert.equal(hasReadableFirstPort(data), false);
    assert.throws(() => withFirstPort(data, { today }), TypeError);
  }
  assert.throws(() => withFirstPort(voyage(), { today: '2027-01-25' }), TypeError);
  assert.throws(() => withFirstPort(voyage(), { today, changes: { savedOn: '2027-01-05' } }), TypeError);
});
