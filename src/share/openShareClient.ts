import type { SupabaseClient } from '@supabase/supabase-js';

import type { GuestWantList, WantListItem } from '../wantListStore/types.ts';
import type { ItemCondition } from '../collectionStore/types.ts';
import { getSupabaseClient } from '../shared/supabase/client.ts';

export type OpenSharePayload =
  | { targetKind: 'want_list'; list: GuestWantList }
  | { targetKind: 'deck'; deck: Record<string, unknown> };

type WantListItemRow = {
  id: string;
  card_id: string;
  quantity: number;
  target_set: string | null;
  target_rarity: string | null;
  note: string | null;
  acquired: boolean;
  purchase_price: number | null;
  condition: ItemCondition | null;
};

function rowToWantListItem(row: WantListItemRow): WantListItem {
  return {
    id: row.id,
    cardId: Number.parseInt(row.card_id, 10),
    quantity: row.quantity,
    setCode: row.target_set?.trim() || 'UNKNOWN',
    rarity: row.target_rarity?.trim() || 'Unknown',
    ...(row.note ? { note: row.note } : {}),
    ...(row.purchase_price != null ? { purchasePrice: Number(row.purchase_price) } : {}),
    ...(row.condition != null ? { condition: row.condition } : {}),
    acquiredAt: row.acquired ? new Date().toISOString() : null,
    updatedAt: new Date().toISOString(),
  };
}

export async function openShareByToken(
  token: string,
  clientOverride?: SupabaseClient | null,
): Promise<OpenSharePayload | null> {
  const client = clientOverride ?? getSupabaseClient();
  if (!client) {
    return null;
  }

  const { data, error } = await client.rpc('open_share', { token });
  if (error || data == null) {
    return null;
  }

  const record = data as {
    target_kind?: string;
    target?: unknown;
  };

  if (record.target_kind === 'want_list' && typeof record.target === 'object' && record.target) {
    const payload = record.target as {
      list?: { id: string; name: string; updated_at: string };
      items?: WantListItemRow[];
      id?: string;
      name?: string;
      updated_at?: string;
    };
    const listRow =
      payload.list ??
      (payload.id && payload.name && payload.updated_at
        ? { id: payload.id, name: payload.name, updated_at: payload.updated_at }
        : null);
    if (!listRow) {
      return null;
    }
    const itemsRaw = payload.items ?? [];
    const list: GuestWantList = {
      id: listRow.id,
      name: listRow.name,
      updatedAt: listRow.updated_at,
      items: itemsRaw.map(rowToWantListItem),
    };
    return { targetKind: 'want_list', list };
  }

  if (record.target_kind === 'deck') {
    return { targetKind: 'deck', deck: record.target as Record<string, unknown> };
  }

  return null;
}
