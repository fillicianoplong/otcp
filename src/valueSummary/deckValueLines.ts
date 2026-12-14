import type { YugiohCard } from '../shared/schema/card.ts';
import type { CollectionItem } from '../collectionStore/types.ts';
import { collectionItemForDeckCard } from './collectionValueMatch.ts';
import type { ValueLine } from './computeValueTotals.ts';

function countIds(ids: readonly number[]): Map<number, number> {
  const counts = new Map<number, number>();
  for (const id of ids) {
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return counts;
}

export function valueLinesFromDeckCardIds(
  zones: { main: readonly number[]; extra: readonly number[]; side: readonly number[] },
  catalogById: ReadonlyMap<number, YugiohCard>,
  collectionItems: readonly CollectionItem[],
): ValueLine[] {
  const allIds = [...zones.main, ...zones.extra, ...zones.side];
  const counts = countIds(allIds);
  const lines: ValueLine[] = [];

  for (const [cardId, quantity] of counts) {
    const card = catalogById.get(cardId);
    const market = card?.prices?.tcgplayer;
    const collection = card ? collectionItemForDeckCard(card, collectionItems) : undefined;
    lines.push({
      quantity,
      marketUnit: market != null && market > 0 ? market : undefined,
      purchaseUnit: collection?.purchasePrice ?? null,
      myValueUnit: collection?.myValue ?? null,
    });
  }

  return lines;
}
