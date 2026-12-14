import { describe, expect, it, vi, afterEach } from 'vitest';

import { ownedMissingCaption, deckMissingEntries } from '../../src/deckEditor/deckOwnedMissing.ts';

vi.mock('../../src/collectionStore/index.ts', () => ({
  ownedCountForCard: (cardId: number) => (cardId === 1 ? 1 : 0),
}));

describe('deck owned/missing', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('computes missing copies per card', () => {
    const entries = deckMissingEntries({
      main: [1, 1, 1, 2],
      extra: [],
      side: [],
      skillId: null,
    });
    const darkMagician = entries.find((entry) => entry.cardId === 1);
    expect(darkMagician?.missing).toBe(2);
    expect(ownedMissingCaption(1, 3)).toBe('Owned 1 · Missing 2');
    expect(ownedMissingCaption(5, 3)).toBe('Owned 3');
  });
});