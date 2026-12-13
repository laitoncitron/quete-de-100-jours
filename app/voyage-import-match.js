import { same } from './voyage-store.js';

// Accept only a verified source ID. Local storage IDs and file names alone do
// not establish that two records came from the same voyage.
export function classifyVoyageImport(existing, sourceId, record) {
  if (typeof sourceId !== 'string' || !sourceId) return { kind: 'unidentified' };
  const candidates = existing.filter(voyage => voyage.sourceId === sourceId);
  const matches = candidates.filter(voyage => same(voyage.record, record));
  if (matches.length === 1) return { kind: 'duplicate', existingId: matches[0].id };
  if (matches.length > 1) return { kind: 'unidentified' };
  return { kind: candidates.length ? 'conflict' : 'new' };
}
