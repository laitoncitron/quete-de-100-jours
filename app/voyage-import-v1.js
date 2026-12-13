import { isReadableVoyage } from './model.js';
import { parseVoyageImportJson } from './voyage-import-json.js';

export function readLegacyVoyageFile(source) {
  const voyage = parseVoyageImportJson(source);
  if (!isReadableVoyage(voyage)) throw new TypeError('Unsupported or invalid v1 voyage');
  return voyage;
}
