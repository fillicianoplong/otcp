import { describe, expect, it } from 'vitest';

import { encodeMassEntry, wantListItemsToExportLists } from '../../src/exportCodec/index.ts';

describe('want list export', () => {
  it('maps active items to mass entry lines', () => {
    const lists = wantListItemsToExportLists([
      {
        id: 'a',
        cardId: 1,
        quantity: 2,
        setCode: 'X',
        rarity: 'Rare',
        updatedAt: 't',
      },
    ]);
    const text = encodeMassEntry(lists, (id) =>
      id === 1 ? { name: 'Sample Card', type: 'Monster' } : undefined,
    );
    expect(text).toBe('2 Sample Card');
  });
});
