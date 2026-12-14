import type { DeckExportLists, ExportCardLookup } from './types.ts';
import { allDeckIds } from './sectionIds.ts';

export type AggregatedLine = {
  id: number;
  quantity: number;
  name: string;
};

export function aggregateDeckForNames(
  lists: DeckExportLists,
  lookup: ExportCardLookup,
): AggregatedLine[] {
  const counts = new Map<number, number>();
  const order: number[] = [];
  for (const id of allDeckIds(lists)) {
    counts.set(id, (counts.get(id) ?? 0) + 1);
    if (!order.includes(id)) order.push(id);
  }

  const lines: AggregatedLine[] = [];
  for (const id of order) {
    const meta = lookup(id);
    if (!meta) continue;
    lines.push({
      id,
      quantity: counts.get(id) ?? 0,
      name: meta.name,
    });
  }
  return lines;
}
