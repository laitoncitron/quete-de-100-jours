import assert from 'node:assert/strict';
import test from 'node:test';
import { readLegacyVoyageFile } from '../app/voyage-import-v1.js';

const preparation = { version: 1, step: 'preparation', islands: {}, journals: {} };
const map = {
  ...preparation, step: 'map', departedOn: '2026-12-12',
  names: { adventurer: '架空', fairy: '架空' }, destination: { name: '架空の島' }
};

test('v1 preparation and active voyages retain optional and unknown data', () => {
  for (const input of [preparation, { ...map, future: { list: [null, '架空'] } }]) {
    assert.deepEqual(readLegacyVoyageFile(JSON.stringify(input)), input);
  }
});

test('v1 reader rejects absent data, unsupported versions, dates and malformed journals', () => {
  for (const input of [null, [], { ...map, version: 2 }, { ...map, departedOn: '2026-02-30' },
    { ...map, journals: { '2026-12-13': { morning: { wish: 4 } } } }]) {
    assert.throws(() => readLegacyVoyageFile(JSON.stringify(input)), /invalid v1 voyage/);
  }
  assert.throws(() => readLegacyVoyageFile('{"version":1,"version":1}'), /Duplicate JSON property/);
});
