/**
 * @vitest-environment jsdom
 */
import { describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';

import { listSavedCollectionItems } from '../../src/collectionStore/savedCollectionStore.ts';

function createCollectionMock(options: {
  session?: { user: { id: string } } | null;
  selectRows?: unknown[];
  errors?: { select?: { message: string } | null };
}): SupabaseClient {
  const session = options.session ?? { user: { id: 'user-1' } };
  const auth = {
    getSession: vi.fn(async () => ({ data: { session }, error: null })),
  };
  const from = vi.fn((table: string) => {
    expect(table).toBe('collection_items');
    return {
      select: vi.fn(async () => ({
        data: options.selectRows ?? [],
        error: options.errors?.select ?? null,
      })),
    };
  });

  return { auth, from } as unknown as SupabaseClient;
}

describe('savedCollectionStore', () => {
  it('maps collection rows', async () => {
    const client = createCollectionMock({
      selectRows: [
        {
          id: '11111111-1111-4111-8111-111111111111',
          card_id: '46986420',
          quantity: 2,
          set_code: 'SDY-006',
          rarity: 'Ultra Rare',
          purchase_price: null,
          condition: null,
        },
      ],
    });

    const result = await listSavedCollectionItems(client);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.items).toHaveLength(1);
      expect(result.items[0]?.cardId).toBe(46986420);
      expect(result.items[0]?.quantity).toBe(2);
    }
  });

  it('requires a client', async () => {
    const result = await listSavedCollectionItems(null);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe('unauthorized');
    }
  });
});
