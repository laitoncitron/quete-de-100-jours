import { isReadableVoyage } from './model.js';

export function prepareVoyageSave(data, snapshot, pendingSave, makeId = () => crypto.randomUUID()) {
  if (!isReadableVoyage(data)) throw new TypeError('Invalid voyage data');

  // Keep the caller's exact JSON comparison, including property order.
  const fingerprint = JSON.stringify(data);
  const operationId = pendingSave?.fingerprint === fingerprint
    ? pendingSave.operationId : makeId();
  return {
    retry: { fingerprint, operationId },
    plan: {
      operationId, expectedGeneration: snapshot.generation, additions: [],
      replacement: { id: snapshot.currentId, data }
    }
  };
}
