import test from 'node:test';
import assert from 'node:assert/strict';
import { parseImportFile } from '../app/voyage-import-preview.js';
import { writeVoyageArchiveEnvelope } from '../app/voyage-import-v2.js';
import { UneditablePortError, withFirstPort } from '../app/voyage-port-transaction.js';

const voyage = () => ({ version: 1, step: 'map', departedOn: '2026-12-07',
  islands: {}, journals: {}, destination: { name: '架空の島' },
  names: { adventurer: '架空', fairy: '架空' } });

test('normal backup round trip preserves the first port, unknown ports, and active voyage', () => {
  const first = withFirstPort({ ...voyage(), ports: { 29: { future: { keep: null }, found: null },
    50: { unknown: ['元の記録'] } } }, { today: '2027-01-04', changes: { seaName: '海 🌊\n航跡' } });
  const second = voyage();
  const voyages = [{ id: 'a', data: first }, { id: 'b', data: second }];
  const source = writeVoyageArchiveEnvelope({ voyages, currentId: 'a' });
  const restored = parseImportFile(source);
  assert.deepEqual(restored.voyages, voyages);
  assert.equal(restored.currentId, 'a');
  assert.equal(Object.hasOwn(restored.voyages[1].data, 'ports'), false);
});

test('legacy and archive preflight reject malformed first port records', () => {
  const valid = voyage();
  for (const ports of [null, [], { 29: null }, { 29: { found: 7 } },
    { 29: { savedOn: null } }, { 29: { savedOn: '2027-02-29' } }]) {
    const invalid = { ...voyage(), ports };
    const archive = { version: 2, currentId: 'a', voyages: [{ id: 'a', data: valid }, { id: 'b', data: invalid }] };
    assert.throws(() => parseImportFile(JSON.stringify(invalid)), UneditablePortError);
    assert.throws(() => parseImportFile(JSON.stringify(archive)), UneditablePortError);
  }
});

test('unknown later-port shape is preserved without first-port validation', () => {
  const legacy = { ...voyage(), ports: { 50: { other: [null, '架空'] }, future: 'unknown' } };
  assert.deepEqual(parseImportFile(JSON.stringify(legacy)).voyages[0].data, legacy);
});
