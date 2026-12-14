import { formatStorePrice } from '../prices/formatPrice.ts';
import type { YugiohCard } from '../shared/schema/card.ts';
import type { CollectionItem, ItemCondition } from '../collectionStore/types.ts';

const CONDITION_LABEL: Record<ItemCondition, string> = {
  nm: 'Near Mint',
  lp: 'Lightly Played',
  mp: 'Moderately Played',
  hp: 'Heavily Played',
  dmg: 'Damaged',
};

export function collectionConditionLabel(condition: ItemCondition | null | undefined): string {
  if (!condition) return '—';
  return CONDITION_LABEL[condition];
}

export function collectionPurchaseCell(item: CollectionItem): string {
  return formatStorePrice(item.purchasePrice ?? undefined, 'USD');
}

export function collectionMarketCell(card: YugiohCard | undefined): string {
  if (!card) return '—';
  return formatStorePrice(card.prices?.tcgplayer, 'USD');
}
