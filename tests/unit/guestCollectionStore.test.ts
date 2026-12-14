/**
 * @vitest-environment jsdom
 */
import { afterEach, describe, expect, it } from 'vitest';

import {
  addOrIncrementCollectionItem,
  clearGuestCollectionStorage,
  listGuestCollectionItems,
  ownedCountForCard,
} from '../../src/collectionStore/index.ts';

describe('guest collection store', () => {
  afterEach(() => {
    clearGuestCollectionStorage();
  });

  it('adds and increments by printing', () => {
    addOrIncrementCollectionItem({
      cardId: 46986420,
      setCode: 'SDY-006',
      rarity: 'Ultra Rare',
      quantity: 2,
    });
    expect(ownedCountForCard(46986420)).toBe(2);
    addOrIncrementCollectionItem({
      cardId: 46986420,
      setCode: 'SDY-006',
      rarity: 'Ultra Rare',
    });
    expect(ownedCountForCard(46986420)).toBe(3);
    expect(listGuestCollectionItems()).toHaveLength(1);
  });

  it('keeps separate rows per printing', () => {
    addOrIncrementCollectionItem({
      cardId: 46986420,
      setCode: 'A',
      rarity: 'Common',
    });
    addOrIncrementCollectionItem({
      cardId: 46986420,
      setCode: 'B',
      rarity: 'Rare',
    });
    expect(listGuestCollectionItems()).toHaveLength(2);
    expect(ownedCountForCard(46986420)).toBe(2);
  });
});
