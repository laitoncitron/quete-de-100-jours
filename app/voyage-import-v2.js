import { parseVoyageImportJson } from './voyage-import-json.js';

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);

// Preflight the draft all-voyage export envelope before checking each record.
export function readVoyageArchiveEnvelope(source) {
  return validateArchiveEnvelope(parseVoyageImportJson(source));
}

export function writeVoyageArchiveEnvelope(snapshot) {
  const archive = validateArchiveEnvelope({ ...snapshot, version: 2 });
  const source = JSON.stringify(archive);
  readVoyageArchiveEnvelope(source);
  return source;
}

export function validateArchiveEnvelope(archive) {
  if (!isRecord(archive) || archive.version !== 2 || !Array.isArray(archive.voyages)) {
    throw new TypeError('Unsupported voyage archive');
  }

  const ids = new Set();
  for (const voyage of archive.voyages) {
    if (!isRecord(voyage) || typeof voyage.id !== 'string' || !voyage.id.trim() ||
        ids.has(voyage.id) || !isRecord(voyage.data)) {
      throw new TypeError('Invalid or duplicate voyage in archive');
    }
    ids.add(voyage.id);
  }
  if (archive.currentId !== null && !ids.has(archive.currentId)) {
    throw new TypeError('Current voyage is missing from archive');
  }
  return archive;
}
