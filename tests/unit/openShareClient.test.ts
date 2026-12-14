/**
 * @vitest-environment jsdom
 */
import { describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';

import { openShareByToken } from '../../src/share/openShareClient.ts';

describe('openShareClient', () => {
  it('returns null when RPC fails', async () => {
    const client = {
      rpc: vi.fn(async () => ({ data: null, error: { message: 'nope' } })),
    } as unknown as SupabaseClient;
    const result = await openShareByToken('abc', client);
    expect(result).toBeNull();
  });

  it('maps want_list payloads with items', async () => {
    const client = {
      rpc: vi.fn(async () => ({
        data: {
          target_kind: 'want_list',
          target: {
            list: { id: 'l1', name: 'Test', updated_at: '2026-01-01T00:00:00.000Z' },
            items: [
              {
                id: 'i1',
                card_id: '46986420',
                quantity: 1,
                target_set: 'SDY',
                target_rarity: 'UR',
                note: null,
                acquired: false,
                purchase_price: null,
                condition: null,
              },
            ],
          },
        },
        error: null,
      })),
    } as unknown as SupabaseClient;

    const result = await openShareByToken('token', client);
    expect(result?.targetKind).toBe('want_list');
    if (result?.targetKind === 'want_list') {
      expect(result.list.name).toBe('Test');
      expect(result.list.items).toHaveLength(1);
      expect(result.list.items[0]?.cardId).toBe(46986420);
    }
  });
});
