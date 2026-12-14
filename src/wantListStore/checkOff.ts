import { addOrIncrementCollectionItem } from '../collectionStore/index.ts';
import { getGuestWantList, updateWantListItem } from './guestWantListStore.ts';

function nowIso(): string {
  return new Date().toISOString();
}

/** Marks a want-list row acquired and optionally merges it into the guest collection. */
export function checkOffWantListItem(options: {
  listId: string;
  itemId: string;
  addToCollection: boolean;
  copyPurchasePrice: boolean;
}): boolean {
  const list = getGuestWantList(options.listId);
  if (!list) return false;
  const item = list.items.find((entry) => entry.id === options.itemId);
  if (!item || item.acquiredAt) return false;

  const acquiredAt = nowIso();
  updateWantListItem(options.listId, options.itemId, { acquiredAt });

  if (!options.addToCollection) {
    return true;
  }

  addOrIncrementCollectionItem({
    cardId: item.cardId,
    setCode: item.setCode,
    rarity: item.rarity,
    quantity: item.quantity,
    ...(options.copyPurchasePrice && item.purchasePrice != null
      ? { purchasePrice: item.purchasePrice }
      : {}),
    ...(item.condition != null ? { condition: item.condition } : {}),
  });
  return true;
}
