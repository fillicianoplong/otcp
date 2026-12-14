import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';

import { getSupabaseClient } from '../shared/supabase/client.ts';
import type { DeckStoreResult } from '../deckStore/outcomes.ts';
import type { CollectionItem, CollectionItemInput, CollectionItemUpdate, ItemCondition } from './types.ts';

const collectionRowSchema = z.object({
  id: z.string().uuid(),
  card_id: z.string(),
  quantity: z.number().int().positive(),
  set_code: z.string(),
  rarity: z.string(),
  purchase_price: z.number().nullable().optional(),
  condition: z.enum(['nm', 'lp', 'mp', 'hp', 'dmg']).nullable().optional(),
  variant_eu: z.boolean().optional(),
  variant_1st: z.boolean().optional(),
  variant_faded: z.boolean().optional(),
  my_value: z.number().nullable().optional(),
});

type CollectionRow = z.infer<typeof collectionRowSchema>;

function resolveClient(clientOverride?: SupabaseClient | null): SupabaseClient | null {
  if (clientOverride !== undefined) {
    return clientOverride;
  }
  return getSupabaseClient();
}

function unauthorized(): DeckStoreResult<never> {
  return {
    ok: false,
    code: 'unauthorized',
    message: 'Sign in to manage your collection.',
    retryable: false,
  };
}

function storeError(message: string, retryable = true): DeckStoreResult<never> {
  return { ok: false, code: 'error', message, retryable };
}

function rowToItem(row: CollectionRow): CollectionItem | null {
  const cardId = Number.parseInt(row.card_id, 10);
  if (!Number.isFinite(cardId) || cardId <= 0) {
    return null;
  }
  return {
    id: row.id,
    cardId,
    quantity: row.quantity,
    setCode: row.set_code,
    rarity: row.rarity,
    updatedAt: new Date().toISOString(),
    ...(row.purchase_price != null ? { purchasePrice: Number(row.purchase_price) } : {}),
    ...(row.condition != null ? { condition: row.condition as ItemCondition } : {}),
    ...(row.variant_eu ? { variantEu: true } : {}),
    ...(row.variant_1st ? { variant1st: true } : {}),
    ...(row.variant_faded ? { variantFaded: true } : {}),
    ...(row.my_value != null ? { myValue: Number(row.my_value) } : {}),
  };
}

export async function listSavedCollectionItems(
  clientOverride?: SupabaseClient | null,
): Promise<DeckStoreResult<{ items: CollectionItem[] }>> {
  const client = resolveClient(clientOverride);
  if (!client) {
    return unauthorized();
  }

  try {
    const { data, error } = await client
      .from('collection_items')
      .select(
        'id, card_id, quantity, set_code, rarity, purchase_price, condition, variant_eu, variant_1st, variant_faded, my_value',
      );

    if (error) {
      return storeError(error.message || 'Could not load collection.');
    }

    const items: CollectionItem[] = [];
    for (const row of data ?? []) {
      const parsed = collectionRowSchema.safeParse(row);
      if (!parsed.success) continue;
      const item = rowToItem(parsed.data);
      if (item) items.push(item);
    }
    return { ok: true, items };
  } catch {
    return storeError('Could not load collection.');
  }
}

export async function addOrIncrementSavedCollectionItem(
  input: CollectionItemInput,
  clientOverride?: SupabaseClient | null,
): Promise<DeckStoreResult<{ item: CollectionItem }>> {
  const client = resolveClient(clientOverride);
  if (!client) {
    return unauthorized();
  }

  const {
    data: { session },
  } = await client.auth.getSession();
  if (!session?.user?.id) {
    return unauthorized();
  }

  const cardId = String(input.cardId);
  const addQty = input.quantity ?? 1;

  try {
    const { data: existing, error: findError } = await client
      .from('collection_items')
      .select(
        'id, card_id, quantity, set_code, rarity, purchase_price, condition, variant_eu, variant_1st, variant_faded, my_value',
      )
      .eq('owner_id', session.user.id)
      .eq('card_id', cardId)
      .eq('set_code', input.setCode)
      .eq('rarity', input.rarity)
      .maybeSingle();

    if (findError) {
      return storeError(findError.message || 'Could not update collection.');
    }

    if (existing) {
      const parsed = collectionRowSchema.safeParse(existing);
      if (!parsed.success) {
        return storeError('Collection data is invalid.', false);
      }
      const nextQty = parsed.data.quantity + addQty;
      const patch: Record<string, unknown> = { quantity: nextQty };
      if (input.purchasePrice !== undefined) patch.purchase_price = input.purchasePrice;
      if (input.condition !== undefined) patch.condition = input.condition;

      const { data: updated, error: updateError } = await client
        .from('collection_items')
        .update(patch)
        .eq('id', parsed.data.id)
        .select(
          'id, card_id, quantity, set_code, rarity, purchase_price, condition, variant_eu, variant_1st, variant_faded, my_value',
        )
        .single();

      if (updateError || !updated) {
        return storeError(updateError?.message || 'Could not update collection.');
      }
      const parsedUpdated = collectionRowSchema.safeParse(updated);
      if (!parsedUpdated.success) {
        return storeError('Collection data is invalid.', false);
      }
      const item = rowToItem(parsedUpdated.data);
      if (!item) return storeError('Collection data is invalid.', false);
      return { ok: true, item };
    }

    const { data: inserted, error: insertError } = await client
      .from('collection_items')
      .insert({
        owner_id: session.user.id,
        card_id: cardId,
        quantity: addQty,
        set_code: input.setCode,
        rarity: input.rarity,
        ...(input.purchasePrice !== undefined ? { purchase_price: input.purchasePrice } : {}),
        ...(input.condition != null ? { condition: input.condition } : {}),
        ...(input.variantEu ? { variant_eu: true } : {}),
        ...(input.variant1st ? { variant_1st: true } : {}),
        ...(input.variantFaded ? { variant_faded: true } : {}),
        ...(input.myValue !== undefined ? { my_value: input.myValue } : {}),
      })
      .select(
        'id, card_id, quantity, set_code, rarity, purchase_price, condition, variant_eu, variant_1st, variant_faded, my_value',
      )
      .single();

    if (insertError || !inserted) {
      return storeError(insertError?.message || 'Could not add to collection.');
    }
    const parsedInserted = collectionRowSchema.safeParse(inserted);
    if (!parsedInserted.success) {
      return storeError('Collection data is invalid.', false);
    }
    const item = rowToItem(parsedInserted.data);
    if (!item) return storeError('Collection data is invalid.', false);
    return { ok: true, item };
  } catch {
    return storeError('Could not update collection.');
  }
}

export async function updateSavedCollectionItem(
  id: string,
  patch: CollectionItemUpdate,
  clientOverride?: SupabaseClient | null,
): Promise<DeckStoreResult> {
  const client = resolveClient(clientOverride);
  if (!client) {
    return unauthorized();
  }

  const update: Record<string, unknown> = {};
  if (patch.quantity !== undefined) update.quantity = patch.quantity;
  if (patch.purchasePrice !== undefined) update.purchase_price = patch.purchasePrice;
  if (patch.condition !== undefined) update.condition = patch.condition;
  if (patch.variantEu !== undefined) update.variant_eu = patch.variantEu;
  if (patch.variant1st !== undefined) update.variant_1st = patch.variant1st;
  if (patch.variantFaded !== undefined) update.variant_faded = patch.variantFaded;
  if (patch.myValue !== undefined) update.my_value = patch.myValue;

  if (Object.keys(update).length === 0) {
    return { ok: true };
  }

  try {
    if (patch.quantity !== undefined && patch.quantity <= 0) {
      const { data, error } = await client.from('collection_items').delete().eq('id', id).select('id');
      if (error) return storeError(error.message || 'Could not remove collection item.');
      if (!data?.length) return storeError('Collection item not found.', false);
      return { ok: true };
    }

    const { data, error } = await client
      .from('collection_items')
      .update(update)
      .eq('id', id)
      .select('id');

    if (error) return storeError(error.message || 'Could not update collection item.');
    if (!data?.length) return storeError('Collection item not found.', false);
    return { ok: true };
  } catch {
    return storeError('Could not update collection item.');
  }
}