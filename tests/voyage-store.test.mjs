import assert from 'node:assert/strict';
import test from 'node:test';
import { createVoyageStore, VoyageStoreConflict } from '../app/voyage-store.js';

const voyage = id => ({ id, data: { notes: '架空', future: ['保持'] } });
const plan = (operationId, expectedGeneration, additions, currentId) =>
  ({ operationId, expectedGeneration, additions, currentId });

function fixture(applied = [], generation = 0) {
  let state = { generation, voyages: [voyage('old')], currentId: 'old', pending: null, applied };
  let writes = 0;
  let failNextWrite = false;
  const transact = async (mode, operation) => {
    let next;
    const result = operation(structuredClone(state), value => {
      assert.equal(mode, 'readwrite');
      if (failNextWrite) {
        failNextWrite = false;
        throw new Error('storage full');
      }
      next = structuredClone(value);
    });
    if (next) {
      state = next;
      writes++;
    }
    return result;
  };
  return {
    tab: () => createVoyageStore(transact),
    writes: () => writes,
    failWrite() { failNextWrite = true; },
    corruptCandidate() { state.pending.snapshot.voyages[0].data.notes = 'changed'; }
  };
}

test('the last valid generation remains readable and cannot stage another update', async () => {
  const generation = Number.MAX_SAFE_INTEGER;
  const f = fixture([], generation);
  const tab = f.tab();
  const before = await tab.read();
  assert.equal(await tab.commit(plan('empty', generation, [])), 'unchanged');
  await assert.rejects(tab.commit(plan('add', generation, [voyage('new')])), /cannot advance/);
  assert.deepEqual(await tab.read(), before);
  assert.equal(f.writes(), 0);
});

test('additive activation preserves existing records and retries do not duplicate', async () => {
  const f = fixture();
  const tab = f.tab();
  const input = plan('import', 0, [voyage('new')]);
  assert.equal(await tab.commit(input), 'applied');
  assert.deepEqual(await f.tab().read(), {
    generation: 1, voyages: [voyage('old'), voyage('new')], currentId: 'old', verificationPending: false
  });
  assert.equal(await f.tab().commit(input), 'already-applied');
  await assert.rejects(tab.commit(plan('import', 1, [voyage('different')])), VoyageStoreConflict);
  await assert.rejects(tab.commit({ ...input, currentId: 'new' }), VoyageStoreConflict);
  assert.equal((await tab.read()).currentId, 'old');
  assert.equal(f.writes(), 2);
  assert.equal(await tab.commit(plan('switch', 1, [], 'new')), 'applied');
  assert.equal((await tab.read()).currentId, 'new');
});

test('a legacy operation receipt keeps the voyage readable but cannot confirm a retry', async () => {
  const f = fixture(['legacy-import']);
  const tab = f.tab();
  const before = await tab.read();
  await assert.rejects(tab.commit(plan('legacy-import', 0, [voyage('new')])), VoyageStoreConflict);
  assert.deepEqual(await tab.read(), before);
  assert.equal(f.writes(), 0);
});

test('receipt comparison ignores object key order and preserves unknown array order', async () => {
  const f = fixture();
  const tab = f.tab();
  const original = { id: 'new', data: { notes: '架空', future: [null, '保持'] } };
  const reordered = { data: { future: [null, '保持'], notes: '架空' }, id: 'new' };
  const changed = { ...reordered, data: { ...reordered.data, future: ['保持', null] } };

  assert.equal(await tab.commit(plan('import', 0, [original])), 'applied');
  assert.equal(await f.tab().commit(plan('import', 0, [reordered])), 'already-applied');
  await assert.rejects(f.tab().commit(plan('import', 0, [changed])), VoyageStoreConflict);
  assert.deepEqual((await f.tab().read()).voyages, [voyage('old'), original]);
  assert.equal(f.writes(), 2);
});

test('no-op makes no writes and stale confirmation is refused', async () => {
  const f = fixture();
  const tab = f.tab();
  assert.equal(await tab.commit(plan('empty', 0, [])), 'unchanged');
  assert.equal(f.writes(), 0);
  assert.equal(await tab.commit(plan('new', 0, [voyage('new')])), 'applied');
  await assert.rejects(f.tab().commit(plan('stale', 0, [])), VoyageStoreConflict);
  assert.equal(f.writes(), 2);
});

test('a failed or corrupted staging operation never replaces active voyages', async () => {
  const f = fixture();
  const tab = f.tab();
  f.failWrite();
  await assert.rejects(tab.commit(plan('failed', 0, [voyage('failed')])), /storage full/);
  assert.equal(f.writes(), 0);
  const input = plan('pending', 0, [voyage('new')], 'new');
  const inFlight = tab.commit(input);
  f.corruptCandidate();
  await assert.rejects(inFlight, /verification failed/);
  const other = f.tab();
  assert.deepEqual(await other.read(), {
    generation: 0, voyages: [voyage('old')], currentId: 'old', verificationPending: true
  });
  await assert.rejects(other.commit(plan('concurrent', 0, [voyage('other')])), VoyageStoreConflict);
  assert.equal(await other.discardPending('another-operation'), false);
  assert.equal(await other.discardPending('pending'), true);
  assert.equal(await other.commit(input), 'applied');
});

test('a normal edit replaces only current voyage data and cannot overwrite another voyage after a switch', async () => {
  const f = fixture();
  const tab = f.tab();
  const second = voyage('second');
  assert.equal(await tab.commit(plan('add', 0, [second])), 'applied');
  const replacement = { id: 'old', data: { ...voyage('old').data, note: '架空の更新' } };
  assert.equal(await tab.commit({ ...plan('edit', 1, []), replacement }), 'applied');
  assert.deepEqual((await f.tab().read()).voyages, [replacement, second]);
  assert.equal(await tab.commit(plan('switch', 2, [], second.id)), 'applied');

  const before = await tab.read();
  const writes = f.writes();
  for (const generation of [2, 3]) {
    await assert.rejects(tab.commit({ ...plan('stale', generation, []), replacement }), VoyageStoreConflict);
  }
  await assert.rejects(tab.commit({ ...plan('mixed', 3, [], 'old'), replacement }), TypeError);
  assert.deepEqual(await tab.read(), before);
  assert.equal(f.writes(), writes);
});
