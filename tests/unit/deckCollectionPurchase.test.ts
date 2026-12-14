import { describe, expect, it } from 'vitest';

import type { CollectionItem } from '../../src/collectionStore/types.ts';
import type { YugiohCard } from '../../src/shared/schema/card.ts';
import { collectionItemForDeckCard } from '../../src/valueSummary/collectionValueMatch.ts';
import { valueLinesFromDeckCardIds } from '../../src/valueSummary/deckValueLines.ts';

const sampleCard = {
  id: 42,
  name: 'Sample',
  sets: [{ setCode: 'SDY', setRarity: 'Common' }],
  prices: { tcgplayer: 5 },
} as YugiohCard;

describe('deck purchase price from collection', () => {
  it('uses purchase price from a matching collection printing', () => {
    const items: CollectionItem[] = [
      {
        id: 'a',
        cardId: 42,
        quantity: 3,
        setCode: 'SDY',
        rarity: 'Common',
        purchasePrice: 4.5,
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ];
    const matched = collectionItemForDeckCard(sampleCard, items);
    expect(matched?.purchasePrice).toBe(4.5);

    const catalog = new Map([[42, sampleCard]]);
    const lines = valueLinesFromDeckCardIds(
      { main: [42, 42], extra: [], side: [] },
      catalog,
      items,
    );
    expect(lines).toHaveLength(1);
    expect(lines[0]?.quantity).toBe(2);
    expect(lines[0]?.purchaseUnit).toBe(4.5);
  });
});
