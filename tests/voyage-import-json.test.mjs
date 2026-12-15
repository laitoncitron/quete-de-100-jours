import assert from 'node:assert/strict';
import test from 'node:test';
import { parseVoyageImportJson } from '../app/voyage-import-json.js';

test('preflight preserves unknown fields, nested structure, and supported decimal values', () => {
  const parsed = parseVoyageImportJson('{"future":[null,0.120,1.25e-2,{"x":1},{"x":2}],"x":"1e999"}');
  assert.deepEqual(parsed, { future: [null, 0.12, 0.0125, { x: 1 }, { x: 2 }], x: '1e999' });
});

test('preflight rejects duplicate decoded property names', () => {
  assert.throws(() => parseVoyageImportJson('{"future":[{"x":1,"\\u0078":2}]}'), /Duplicate JSON property/);
  assert.throws(() => parseVoyageImportJson('{"x":{"x":1},"x":3}'), /Duplicate JSON property/);
});

test('preflight rejects numbers that would lose information on write-back', () => {
  for (const source of ['1e999', '1e-999', '-0', '9007199254740993', '0.10000000000000000001']) {
    assert.throws(() => parseVoyageImportJson('{"x":' + source + '}'), /cannot be preserved/);
  }
  assert.throws(() => parseVoyageImportJson('{"x":,}'), SyntaxError);
});
