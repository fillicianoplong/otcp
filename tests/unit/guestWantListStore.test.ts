/**
 * @vitest-environment jsdom
 */
import { afterEach, describe, expect, it } from 'vitest';

import {
  addOrIncrementWantListItem,
  clearGuestWantListsStorage,
  createGuestWantList,
  deleteGuestWantList,
  getGuestWantList,
  renameGuestWantList,
  wantListQuantityForCard,
} from '../../src/wantListStore/index.ts';

describe('guest want list store', () => {
  afterEach(() => {
    clearGuestWantListsStorage();
  });

  it('creates, renames, and deletes lists', () => {
    const list = createGuestWantList('Trade targets');
    expect(getGuestWantList(list.id)?.name).toBe('Trade targets');
    renameGuestWantList(list.id, 'Show list');
    expect(getGuestWantList(list.id)?.name).toBe('Show list');
    expect(deleteGuestWantList(list.id)).toBe(true);
    expect(getGuestWantList(list.id)).toBeNull();
  });

  it('adds and increments items by printing', () => {
    const list = createGuestWantList();
    addOrIncrementWantListItem(list.id, {
      cardId: 46986420,
      setCode: 'SDY-006',
      rarity: 'Ultra Rare',
      quantity: 2,
      note: 'NM preferred',
    });
    const updated = getGuestWantList(list.id);
    expect(updated?.items).toHaveLength(1);
    expect(updated?.items[0]?.note).toBe('NM preferred');
    expect(wantListQuantityForCard(updated!, 46986420)).toBe(2);
    addOrIncrementWantListItem(list.id, {
      cardId: 46986420,
      setCode: 'SDY-006',
      rarity: 'Ultra Rare',
    });
    expect(wantListQuantityForCard(getGuestWantList(list.id)!, 46986420)).toBe(3);
  });
});
