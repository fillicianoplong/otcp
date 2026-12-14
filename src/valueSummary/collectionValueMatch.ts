import { defaultPrintingFromCard, printingKey } from '../collectionStore/printingFromCard.ts';
import type { CollectionItem } from '../collectionStore/types.ts';
import type { YugiohCard } from '../shared/schema/card.ts';

export function collectionItemForDeckCard(
  card: YugiohCard,
  items: readonly CollectionItem[],
): CollectionItem | undefined {
  const printing = defaultPrintingFromCard(card);
  const key = printingKey(printing.setCode, printing.rarity);
  const exact = items.find(
    (item) =>
      item.cardId === card.id && printingKey(item.setCode, item.rarity) === key,
  );
  if (exact) return exact;
  return items.find((item) => item.cardId === card.id);
}

export function collectionItemForListPrinting(
  cardId: number,
  setCode: string,
  rarity: string,
  items: readonly CollectionItem[],
): CollectionItem | undefined {
  const key = printingKey(setCode, rarity);
  return items.find(
    (item) => item.cardId === cardId && printingKey(item.setCode, item.rarity) === key,
  );
}