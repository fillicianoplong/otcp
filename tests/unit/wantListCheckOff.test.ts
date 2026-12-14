/**
 * @vitest-environment jsdom
 */
import { afterEach, describe, expect, it } from 'vitest';

import {
  listGuestCollectionItems,
  clearGuestCollectionStorage,
} from '../../src/collectionStore/index.ts';
import {
  addOrIncrementWantListItem,
  clearGuestWantListsStorage,
  createGuestWantList,
  getGuestWantList,
} from '../../src/wantListStore/index.ts';
import { checkOffWantListItem } from '../../src/wantListStore/checkOff.ts';

describe('want list check-off', () => {
  afterEach(() => {
    clearGuestWantListsStorage();
    clearGuestCollectionStorage();
  });

  it('marks acquired and copies purchase price into collection', () => {
    const list = createGuestWantList();
    const item = addOrIncrementWantListItem(list.id, {
      cardId: 46986420,
      setCode: 'SDY-006',
      rarity: 'Ultra Rare',
      quantity: 2,
      purchasePrice: 4.5,
    });
    expect(item).toBeTruthy();

    expect(
      checkOffWantListItem({
        listId: list.id,
        itemId: item!.id,
        addToCollection: true,
        copyPurchasePrice: true,
      }),
    ).toBe(true);

    const row = getGuestWantList(list.id)!.items.find((entry) => entry.id === item!.id);
    expect(row?.acquiredAt).toBeTruthy();

    const collection = listGuestCollectionItems();
    expect(collection).toHaveLength(1);
    expect(collection[0]?.quantity).toBe(2);
    expect(collection[0]?.purchasePrice).toBe(4.5);
  });
});
