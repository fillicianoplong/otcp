import type { YugiohCard } from '../shared/schema/card.ts';
import type { CollectionItem } from '../collectionStore/types.ts';
import type { ValueLine } from './computeValueTotals.ts';

export function valueLinesFromCollectionItems(
  items: readonly CollectionItem[],
  catalogById: ReadonlyMap<number, YugiohCard>,
): ValueLine[] {
  return items.map((item) => {
    const card = catalogById.get(item.cardId);
    const market = card?.prices?.tcgplayer;
    return {
      quantity: item.quantity,
      marketUnit: market != null && market > 0 ? market : undefined,
      purchaseUnit: item.purchasePrice ?? null,
      myValueUnit: item.myValue ?? null,
    };
  });
}
