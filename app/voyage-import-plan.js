import { classifyVoyageImport } from './voyage-import-match.js';

function contentOf({ id, sourceId, ...record }) {
  return record;
}

// Build the preview from an already validated archive and current store snapshot.
export function planVoyageArchiveImport(snapshot, archive, allocateId) {
  if (snapshot.verificationPending) throw new Error('Voyage storage is awaiting verification');

  const existing = snapshot.voyages.map(voyage => ({
    id: voyage.id, sourceId: voyage.sourceId, record: contentOf(voyage)
  }));
  const allocated = new Set(existing.map(voyage => voyage.id));
  const reservedOrigins = new Set([...existing, ...archive.voyages].map(voyage => voyage.sourceId));
  const additions = [];
  const knownImports = [];
  const entries = archive.voyages.map(voyage => {
    const record = contentOf(voyage);
    if (voyage.sourceId) {
      const withinFile = classifyVoyageImport(knownImports, voyage.sourceId, record);
      if (withinFile.kind === 'duplicate') throw new TypeError('Ambiguous voyage provenance in file');
      knownImports.push({ id: voyage.id, sourceId: voyage.sourceId, record });
    }
    const outcome = classifyVoyageImport(existing, voyage.sourceId, record);
    if (voyage.sourceId && outcome.kind === 'unidentified') {
      throw new TypeError('Ambiguous voyage provenance in storage');
    }
    if (outcome.kind === 'duplicate') {
      return { fileId: voyage.id, targetId: outcome.existingId, kind: outcome.kind };
    }
    const id = allocateId();
    if (typeof id !== 'string' || !id.trim() || allocated.has(id) ||
        (!voyage.sourceId && reservedOrigins.has(id))) {
      throw new TypeError('Could not allocate a unique voyage ID');
    }
    allocated.add(id);
    const sourceId = voyage.sourceId ?? id;
    reservedOrigins.add(sourceId);
    additions.push({ ...voyage, id, sourceId });
    return { fileId: voyage.id, targetId: id, kind: outcome.kind };
  });

  return {
    expectedGeneration: snapshot.generation,
    additions,
    entries,
    suggestedCurrentId: entries.find(entry => entry.fileId === archive.currentId)?.targetId ?? null
  };
}
