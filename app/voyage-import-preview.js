import { hasEditableCouncil, UneditableCouncilError } from './voyage-council-transaction.js';
import { hasReadableFirstPort, UneditablePortError } from './voyage-port-transaction.js';
import { isReadableVoyage } from './model.js';
import { parseVoyageImportJson } from './voyage-import-json.js';
import { planVoyageArchiveImport } from './voyage-import-plan.js';
import { validateArchiveEnvelope } from './voyage-import-v2.js';

export function parseImportFile(source) {
  const parsed = parseVoyageImportJson(source);
  if (isReadableVoyage(parsed)) {
    validateKnownRecords(parsed);
    return { currentId: null, voyages: [{ id: 'legacy-file', data: parsed }] };
  }

  const archive = validateArchiveEnvelope(parsed);
  for (const voyage of archive.voyages) {
    if (!isReadableVoyage(voyage.data) ||
        (Object.hasOwn(voyage, 'sourceId') &&
          (typeof voyage.sourceId !== 'string' || !voyage.sourceId.trim())) ||
        (Object.hasOwn(voyage, 'recordId') &&
          (!voyage.sourceId || typeof voyage.recordId !== 'string' || !voyage.recordId.trim())) ||
        (Object.hasOwn(voyage, 'sourceRecordId') && (!voyage.recordId ||
          typeof voyage.sourceRecordId !== 'string' || !voyage.sourceRecordId.trim() ||
          voyage.sourceRecordId === voyage.recordId))) {
      throw new TypeError('Invalid voyage contents');
    }
    validateKnownRecords(voyage.data);
  }
  return archive;
}

function validateKnownRecords(data) {
  if (!hasReadableFirstPort(data)) {
    throw new UneditablePortError('Existing port data cannot be preserved');
  }
  if (Array.from({ length: 13 }, (_, index) => index + 2).some(number => !hasEditableCouncil(data, number))) {
    throw new UneditableCouncilError('Existing council data cannot be preserved');
  }
}

export async function previewImport(store, archive, allocateId = () => crypto.randomUUID()) {
  const snapshot = await store.read();
  const plan = planVoyageArchiveImport(snapshot, archive, allocateId);
  return { ...plan, existingVoyages: snapshot.voyages, currentId: snapshot.currentId };
}

export function commitImport(store, preview, requestedCurrent, operationId) {
  const available = [...preview.existingVoyages, ...preview.additions];
  if (requestedCurrent !== undefined && !available.some(voyage => voyage.id === requestedCurrent)) {
    throw new TypeError('Invalid current voyage selection');
  }
  const plan = { expectedGeneration: preview.expectedGeneration, additions: preview.additions, operationId };
  if (requestedCurrent !== undefined && requestedCurrent !== preview.currentId) {
    plan.currentId = requestedCurrent;
  }
  return store.commit(plan);
}
