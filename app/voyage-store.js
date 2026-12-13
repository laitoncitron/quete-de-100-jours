const databaseName = 'quete-de-100-jours-v2';
const storeName = 'voyage-state';

export class VoyageStoreConflict extends Error {}

function conflict(message) {
  throw new VoyageStoreConflict(message);
}

function emptyState() {
  return { generation: 0, voyages: [], currentId: null, pending: null, applied: [] };
}

function validateSnapshot(snapshot) {
  const { voyages, currentId } = snapshot;
  if (!Array.isArray(voyages)) throw new TypeError('Invalid voyage collection');
  const ids = new Set();
  for (const voyage of voyages) {
    if (typeof voyage?.id !== 'string' || !voyage.id || ids.has(voyage.id) ||
        !voyage.data || typeof voyage.data !== 'object' || Array.isArray(voyage.data)) {
      throw new TypeError('Invalid or duplicate voyage');
    }
    ids.add(voyage.id);
  }
  if (currentId !== null && !ids.has(currentId)) throw new TypeError('Invalid current voyage');
}

// The caller supplies validated JSON records. Compare their complete contents,
// including unknown fields. A digest alone is insufficient for activation.
function ordered(value) {
  if (Array.isArray(value)) return value.map(ordered);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, ordered(value[key])]));
  }
  return value;
}

export const same = (left, right) => JSON.stringify(ordered(left)) === JSON.stringify(ordered(right));

function candidateSnapshot(state, plan) {
  let voyages = state.voyages;
  if (plan.replacement) {
    if (plan.replacement.id !== state.currentId) conflict('The edited voyage is no longer current');
    voyages = voyages.map(voyage => voyage.id === state.currentId
      ? { ...voyage, data: plan.replacement.data }
      : voyage);
  }
  return { voyages: [...voyages, ...plan.additions],
    currentId: plan.currentId === undefined ? state.currentId : plan.currentId };
}

function validateState(state) {
  validateSnapshot(state);
  if (!Number.isSafeInteger(state.generation) || state.generation < 0 || !Array.isArray(state.applied) ||
      !state.applied.every(entry => typeof entry === 'string' ||
        (typeof entry?.operationId === 'string' && typeof entry.plan === 'string')) ||
      !Object.hasOwn(state, 'pending')) {
    throw new TypeError('Invalid saved voyage state');
  }
}

function wasApplied(state, operationId, serializedPlan) {
  const entry = state.applied.find(entry =>
    (typeof entry === 'string' ? entry : entry.operationId) === operationId);
  if (entry === undefined) return false;
  if (entry.plan !== serializedPlan) conflict('Cannot verify the previously applied voyage operation');
  return true;
}

export function openVoyageStore(indexedDB) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(storeName);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      resolve(createVoyageStore((mode, operation) => new Promise((done, fail) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const read = store.get('state');
        let result;
        let error;
        read.onsuccess = () => {
          try {
            result = operation(read.result === undefined ? emptyState() : read.result,
              state => store.put(state, 'state'));
          } catch (cause) {
            error = cause;
            tx.abort();
          }
        };
        tx.oncomplete = () => done(result);
        tx.onabort = () => fail(error ?? tx.error ?? new Error('Voyage transaction aborted'));
      }), () => db.close()));
    };
  });
}

// No dependency on the application UI or the v1 localStorage key.
export function createVoyageStore(transact, close = () => {}) {
  function run(mode, operation) {
    return transact(mode, (state, write) => {
      validateState(state);
      return operation(state, write);
    });
  }

  return {
    close,
    read() {
      return run('readonly', state => ({
        generation: state.generation, voyages: state.voyages, currentId: state.currentId,
        verificationPending: state.pending !== null
      }));
    },
    async commit(input) {
      const plan = structuredClone(input);
      if (typeof plan.operationId !== 'string' || !plan.operationId) throw new TypeError('Missing operation ID');
      validateSnapshot({ voyages: plan.additions, currentId: null });
      if (plan.replacement !== undefined) {
        validateSnapshot({ voyages: [plan.replacement], currentId: null });
        if (plan.additions.length || plan.currentId !== undefined) {
          throw new TypeError('A voyage edit cannot add or switch voyages');
        }
      }
      const serializedPlan = JSON.stringify(ordered(plan));
      const stage = await run('readwrite', (state, write) => {
        if (wasApplied(state, plan.operationId, serializedPlan)) return 'already-applied';
        if (state.generation !== plan.expectedGeneration) conflict('Voyages changed; review again');
        if (state.pending !== null) {
          if (!same(state.pending.plan, plan)) conflict('Another voyage operation awaits verification');
          return 'staged';
        }
        if (!plan.replacement && plan.additions.length === 0 && (plan.currentId === undefined || plan.currentId === state.currentId)) {
          return 'unchanged';
        }
        if (state.generation === Number.MAX_SAFE_INTEGER) conflict('Voyage generation cannot advance');
        const snapshot = candidateSnapshot(state, plan);
        validateSnapshot(snapshot);
        write({ ...state, pending: { plan, snapshot: structuredClone(snapshot) } });
        return 'staged';
      });
      if (stage !== 'staged') return stage;

      const candidate = await run('readonly', state => {
        if (wasApplied(state, plan.operationId, serializedPlan)) return null;
        if (!state.pending || !same(state.pending.plan, plan) || state.generation !== plan.expectedGeneration) {
          conflict('Voyage candidate changed');
        }
        const snapshot = candidateSnapshot(state, plan);
        if (!same(state.pending.snapshot, snapshot)) conflict('Voyage verification failed');
        return snapshot;
      });
      if (candidate === null) return 'already-applied';

      return run('readwrite', (state, write) => {
        if (wasApplied(state, plan.operationId, serializedPlan)) return 'already-applied';
        if (state.generation === Number.MAX_SAFE_INTEGER ||
            state.generation !== plan.expectedGeneration || !state.pending ||
            !same(state.pending.plan, plan) || !same(state.pending.snapshot, candidate)) {
          conflict('Voyage candidate changed before activation');
        }
        write({ ...candidate, pending: null, generation: state.generation + 1,
          applied: [...state.applied, { operationId: plan.operationId, plan: serializedPlan }] });
        return 'applied';
      });
    },
    discardPending(operationId) {
      return run('readwrite', (state, write) => {
        if (state.pending?.plan?.operationId !== operationId) return false;
        write({ ...state, pending: null });
        return true;
      });
    }
  };
}
