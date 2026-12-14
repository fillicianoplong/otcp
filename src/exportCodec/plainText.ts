import type { DeckExportLists, ExportCardLookup } from './types.ts';
import { aggregateDeckForNames } from './aggregate.ts';

function sectionBlock(
  title: string,
  ids: number[],
  lookup: ExportCardLookup,
): string[] {
  if (ids.length === 0) return [];
  const counts = new Map<number, number>();
  const order: number[] = [];
  for (const id of ids) {
    counts.set(id, (counts.get(id) ?? 0) + 1);
    if (!order.includes(id)) order.push(id);
  }
  const lines = [title];
  for (const id of order) {
    const meta = lookup(id);
    if (!meta) continue;
    lines.push(`${counts.get(id)}x ${meta.name}`);
  }
  return lines;
}

export function encodePlainTextDeck(lists: DeckExportLists, lookup: ExportCardLookup): string {
  const blocks: string[] = [];
  const mainBlock = sectionBlock('Main', lists.main, lookup);
  const extraBlock = sectionBlock('Extra', lists.extra, lookup);
  const sideBlock = sectionBlock('Side', lists.side, lookup);
  const skillBlock =
    lists.skillId != null
      ? sectionBlock('Skill', [lists.skillId], lookup)
      : [];

  for (const block of [mainBlock, extraBlock, sideBlock, skillBlock]) {
    if (block.length > 0) {
      if (blocks.length > 0) blocks.push('');
      blocks.push(...block);
    }
  }

  if (blocks.length === 0) {
    const aggregated = aggregateDeckForNames(lists, lookup);
    return aggregated.map((line) => `${line.quantity}x ${line.name}`).join('\n');
  }

  return blocks.join('\n');
}