import type { YugiohCard } from '../shared/schema/card.ts';
import type { WantListItem } from '../wantListStore/types.ts';
import type { ValueLine } from './computeValueTotals.ts';

export function valueLinesFromWantListItems(
  items: readonly WantListItem[],
  catalogById: ReadonlyMap<number, YugiohCard>,
): ValueLine[] {
  return items
    .filter((item) => !item.acquiredAt)
    .map((item) => {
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
