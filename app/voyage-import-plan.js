import { classifyVoyageImport } from './voyage-import-match.js';
import { same } from './voyage-store.js';

export class VoyageProvenanceConflict extends TypeError {}

function contentOf({ id, sourceId, recordId, sourceRecordId, ...record }) {
  return record;
}

// Build the preview from an already validated archive and current store snapshot.
export function planVoyageArchiveImport(snapshot, archive, allocateId) {
  if (snapshot.verificationPending) throw new Error('Voyage storage is awaiting verification');

  const existing = snapshot.voyages.map(voyage => ({
    id: voyage.id, sourceId: voyage.sourceId, recordId: voyage.recordId, sourceRecordId: voyage.sourceRecordId, record: contentOf(voyage)
  }));
  const allocated = new Set(existing.map(voyage => voyage.id));
  const reservedOrigins = new Set([...existing, ...archive.voyages].map(voyage => voyage.sourceId));
  const byRecordId = new Map();
  for (const voyage of existing) {
    if (!voyage.recordId) continue;
    if (byRecordId.has(voyage.recordId)) throw new TypeError('Ambiguous voyage provenance in storage');
    byRecordId.set(voyage.recordId, voyage);
  }
  const reservedRecords = new Set(byRecordId.keys());
  const fileRecords = new Set();
  for (const { recordId } of archive.voyages) {
    if (!recordId) continue;
    if (fileRecords.has(recordId)) throw new TypeError('Ambiguous voyage provenance in file');
    fileRecords.add(recordId);
    reservedRecords.add(recordId);
  }
  const duplicateTargets = new Set();
  const additions = [];
  const knownImports = [];
  const entries = archive.voyages.map(voyage => {
    const record = contentOf(voyage);
    if (voyage.sourceId && !voyage.recordId) {
      const withinFile = classifyVoyageImport(knownImports, voyage.sourceId, record);
      if (withinFile.kind === 'duplicate') throw new TypeError('Ambiguous voyage provenance in file');
      knownImports.push({ id: voyage.id, sourceId: voyage.sourceId, record });
    }
    const exact = byRecordId.get(voyage.recordId);
    if (exact && (exact.sourceId !== voyage.sourceId || exact.sourceRecordId !== voyage.sourceRecordId)) {
      throw new VoyageProvenanceConflict('Conflicting voyage record identity');
    }
    const forks = voyage.recordId ? existing.filter(item =>
      item.sourceId === voyage.sourceId && item.sourceRecordId === voyage.recordId && same(item.record, record)) : [];
    const exactMatch = exact && same(exact.record, record);
    if (!exactMatch && forks.length > 1) throw new TypeError('Ambiguous voyage provenance in storage');
    const matched = exactMatch ? exact : forks[0];
    const outcome = voyage.recordId
      ? (matched ? { kind: 'duplicate', existingId: matched.id } : { kind: exact ? 'conflict' : 'new' })
      : classifyVoyageImport(existing, voyage.sourceId, record);
    if (voyage.sourceId && outcome.kind === 'unidentified') {
      throw new TypeError('Ambiguous voyage provenance in storage');
    }
    if (outcome.kind === 'duplicate') {
      if (duplicateTargets.has(outcome.existingId)) throw new TypeError('Ambiguous voyage provenance in file');
      duplicateTargets.add(outcome.existingId);
      return { fileId: voyage.id, targetId: outcome.existingId, kind: outcome.kind };
    }
    const id = allocateId();
    if (typeof id !== 'string' || !id.trim() || allocated.has(id) ||
        (!voyage.sourceId && reservedOrigins.has(id)) ||
        ((!voyage.recordId || exact) && reservedRecords.has(id))) {
      throw new TypeError('Could not allocate a unique voyage ID');
    }
    allocated.add(id);
    const sourceId = voyage.sourceId ?? id;
    reservedOrigins.add(sourceId);
    const recordId = exact ? id : (voyage.recordId ?? id);
    reservedRecords.add(recordId);
    additions.push({ ...voyage, id, sourceId, recordId, ...(exact ? { sourceRecordId: voyage.recordId } : {}) });
    return { fileId: voyage.id, targetId: id, kind: outcome.kind };
  });

  return {
    expectedGeneration: snapshot.generation,
    additions,
    entries,
    suggestedCurrentId: entries.find(entry => entry.fileId === archive.currentId)?.targetId ?? null
  };
}
