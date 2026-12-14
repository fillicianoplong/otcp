import type { DeckExportLists, ExportCardLookup } from './types.ts';
import { aggregateDeckForNames } from './aggregate.ts';

/** TCGplayer Mass Entry lines: `Qty Name` (one line per distinct card). */
export function encodeMassEntry(lists: DeckExportLists, lookup: ExportCardLookup): string {
  const lines = aggregateDeckForNames(lists, lookup);
  if (lines.length === 0) return '';
  return lines.map((line) => `${line.quantity} ${line.name}`).join('\n');
}
