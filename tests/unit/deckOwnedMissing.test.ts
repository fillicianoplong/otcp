import { describe, expect, it } from 'vitest';

import { ownedMissingCaption, deckMissingEntries } from '../../src/deckEditor/deckOwnedMissing.ts';

describe('deck owned/missing', () => {
  it('computes missing copies per card', () => {
    const ownedCount = (cardId: number) => (cardId === 1 ? 1 : 0);
    const entries = deckMissingEntries(
      {
        main: [1, 1, 1, 2],
        extra: [],
        side: [],
        skillId: null,
      },
      ownedCount,
    );
    const darkMagician = entries.find((entry) => entry.cardId === 1);
    expect(darkMagician?.missing).toBe(2);
    expect(ownedMissingCaption(1, 3)).toBe('Owned 1 · Missing 2');
    expect(ownedMissingCaption(5, 3)).toBe('Owned 3');
  });
});
