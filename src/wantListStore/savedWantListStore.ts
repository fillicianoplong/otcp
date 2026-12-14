import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';

import type { DeckStoreResult } from '../deckStore/outcomes.ts';
import { addOrIncrementSavedCollectionItem } from '../collectionStore/savedCollectionStore.ts';
import { getSupabaseClient } from '../shared/supabase/client.ts';
import type { GuestWantList, WantListItem, WantListItemInput, WantListItemUpdate } from './types.ts';
import type { ItemCondition } from '../collectionStore/types.ts';

const listRowSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  updated_at: z.string(),
});

const WANT_LIST_ITEM_SELECT =
  'id, want_list_id, card_id, quantity, target_set, target_rarity, note, acquired, purchase_price, condition, variant_eu, variant_1st, variant_faded, my_value';

const itemRowSchema = z.object({
  id: z.string().uuid(),
  want_list_id: z.string().uuid(),
  card_id: z.string(),
  quantity: z.number().int().positive(),
  target_set: z.string().nullable().optional(),
  target_rarity: z.string().nullable().optional(),
  note: z.string().nullable().optional(),
  acquired: z.boolean(),
  purchase_price: z.number().nullable().optional(),
  condition: z.enum(['nm', 'lp', 'mp', 'hp', 'dmg']).nullable().optional(),
  variant_eu: z.boolean().optional(),
  variant_1st: z.boolean().optional(),
  variant_faded: z.boolean().optional(),
  my_value: z.number().nullable().optional(),
});

type ItemRow = z.infer<typeof itemRowSchema>;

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
    message: 'Sign in to manage want lists.',
    retryable: false,
  };
}

function notFound(): DeckStoreResult<never> {
  return { ok: false, code: 'not_found', message: 'List not found.', retryable: false };
}

function storeError(message: string, retryable = true): DeckStoreResult<never> {
  return { ok: false, code: 'error', message, retryable };
}

function rowToItem(row: ItemRow): WantListItem | null {
  const cardId = Number.parseInt(row.card_id, 10);
  if (!Number.isFinite(cardId) || cardId <= 0) {
    return null;
  }
  return {
    id: row.id,
    cardId,
    quantity: row.quantity,
    setCode: row.target_set?.trim() || 'UNKNOWN',
    rarity: row.target_rarity?.trim() || 'Unknown',
    ...(row.note ? { note: row.note } : {}),
    ...(row.purchase_price != null ? { purchasePrice: Number(row.purchase_price) } : {}),
    ...(row.condition != null ? { condition: row.condition as ItemCondition } : {}),
    ...(row.variant_eu ? { variantEu: true } : {}),
    ...(row.variant_1st ? { variant1st: true } : {}),
    ...(row.variant_faded ? { variantFaded: true } : {}),
    ...(row.my_value != null ? { myValue: Number(row.my_value) } : {}),
    acquiredAt: row.acquired ? new Date().toISOString() : null,
    updatedAt: new Date().toISOString(),
  };
}

function listFromRows(
  listRow: z.infer<typeof listRowSchema>,
  itemRows: ItemRow[],
): GuestWantList {
  const items = itemRows
    .map((row) => rowToItem(row))
    .filter((item): item is WantListItem => item !== null);
  return {
    id: listRow.id,
    name: listRow.name,
    updatedAt: listRow.updated_at,
    items,
  };
}

export async function listSavedWantLists(
  clientOverride?: SupabaseClient | null,
): Promise<DeckStoreResult<{ lists: GuestWantList[] }>> {
  const client = resolveClient(clientOverride);
  if (!client) return unauthorized();

  try {
    const { data, error } = await client
      .from('want_lists')
      .select(
        `id, name, updated_at,
        want_list_items ( ${WANT_LIST_ITEM_SELECT} )`,
      )
      .order('updated_at', { ascending: false });

    if (error) return storeError(error.message || 'Could not load lists.');

    const lists: GuestWantList[] = [];
    for (const row of data ?? []) {
      const parsed = listRowSchema.safeParse(row);
      if (!parsed.success) continue;
      const rawItems = (row as { want_list_items?: unknown }).want_list_items;
      const itemRows: ItemRow[] = [];
      if (Array.isArray(rawItems)) {
        for (const entry of rawItems) {
          const parsedItem = itemRowSchema.safeParse(entry);
          if (parsedItem.success) itemRows.push(parsedItem.data);
        }
      }
      lists.push(listFromRows(parsed.data, itemRows));
    }
    return { ok: true, lists };
  } catch {
    return storeError('Could not load lists.');
  }
}

export async function loadSavedWantList(
  listId: string,
  clientOverride?: SupabaseClient | null,
): Promise<DeckStoreResult<{ list: GuestWantList }>> {
  const client = resolveClient(clientOverride);
  if (!client) return unauthorized();

  try {
    const { data, error } = await client
      .from('want_lists')
      .select(
        `id, name, updated_at,
        want_list_items ( ${WANT_LIST_ITEM_SELECT} )`,
      )
      .eq('id', listId)
      .maybeSingle();

    if (error) return storeError(error.message || 'Could not load list.');
    if (!data) return notFound();

    const parsedList = listRowSchema.safeParse(data);
    if (!parsedList.success) return storeError('List data is invalid.', false);

    const rawItems = (data as { want_list_items?: unknown }).want_list_items;
    const itemRows: ItemRow[] = [];
    if (Array.isArray(rawItems)) {
      for (const entry of rawItems) {
        const parsedItem = itemRowSchema.safeParse(entry);
        if (parsedItem.success) itemRows.push(parsedItem.data);
      }
    }

    return { ok: true, list: listFromRows(parsedList.data, itemRows) };
  } catch {
    return storeError('Could not load list.');
  }
}

export async function createSavedWantList(
  name: string,
  clientOverride?: SupabaseClient | null,
): Promise<DeckStoreResult<{ list: GuestWantList }>> {
  const client = resolveClient(clientOverride);
  if (!client) return unauthorized();

  const {
    data: { session },
  } = await client.auth.getSession();
  if (!session?.user?.id) return unauthorized();

  try {
    const { data, error } = await client
      .from('want_lists')
      .insert({ owner_id: session.user.id, name: name.trim() || 'Untitled list' })
      .select('id, name, updated_at')
      .single();

    if (error || !data) return storeError(error?.message || 'Could not create list.');
    const parsed = listRowSchema.safeParse(data);
    if (!parsed.success) return storeError('List data is invalid.', false);
    return {
      ok: true,
      list: {
        id: parsed.data.id,
        name: parsed.data.name,
        updatedAt: parsed.data.updated_at,
        items: [],
      },
    };
  } catch {
    return storeError('Could not create list.');
  }
}

export async function renameSavedWantList(
  listId: string,
  name: string,
  clientOverride?: SupabaseClient | null,
): Promise<DeckStoreResult> {
  const client = resolveClient(clientOverride);
  if (!client) return unauthorized();

  try {
    const { data, error } = await client
      .from('want_lists')
      .update({ name: name.trim() || 'Untitled list' })
      .eq('id', listId)
      .select('id');

    if (error) return storeError(error.message || 'Could not rename list.');
    if (!data?.length) return notFound();
    return { ok: true };
  } catch {
    return storeError('Could not rename list.');
  }
}

export async function deleteSavedWantList(
  listId: string,
  clientOverride?: SupabaseClient | null,
): Promise<DeckStoreResult> {
  const client = resolveClient(clientOverride);
  if (!client) return unauthorized();

  try {
    const { data, error } = await client.from('want_lists').delete().eq('id', listId).select('id');
    if (error) return storeError(error.message || 'Could not delete list.');
    if (!data?.length) return notFound();
    return { ok: true };
  } catch {
    return storeError('Could not delete list.');
  }
}

export async function addOrIncrementSavedWantListItem(
  listId: string,
  input: WantListItemInput,
  clientOverride?: SupabaseClient | null,
): Promise<DeckStoreResult<{ item: WantListItem }>> {
  const client = resolveClient(clientOverride);
  if (!client) return unauthorized();

  const addQty = input.quantity ?? 1;
  const cardId = String(input.cardId);

  try {
    const { data: existing, error: findError } = await client
      .from('want_list_items')
      .select(
        WANT_LIST_ITEM_SELECT,
      )
      .eq('want_list_id', listId)
      .eq('card_id', cardId)
      .eq('target_set', input.setCode)
      .eq('target_rarity', input.rarity)
      .eq('acquired', false)
      .maybeSingle();

    if (findError) return storeError(findError.message || 'Could not update list.');

    if (existing) {
      const parsed = itemRowSchema.safeParse(existing);
      if (!parsed.success) return storeError('List data is invalid.', false);
      const { data: updated, error: updateError } = await client
        .from('want_list_items')
        .update({
          quantity: parsed.data.quantity + addQty,
          ...(input.note !== undefined ? { note: input.note } : {}),
          ...(input.purchasePrice !== undefined ? { purchase_price: input.purchasePrice } : {}),
        })
        .eq('id', parsed.data.id)
        .select(
          WANT_LIST_ITEM_SELECT,
        )
        .single();

      if (updateError || !updated) return storeError(updateError?.message || 'Could not update list.');
      const parsedUpdated = itemRowSchema.safeParse(updated);
      if (!parsedUpdated.success) return storeError('List data is invalid.', false);
      const item = rowToItem(parsedUpdated.data);
      if (!item) return storeError('List data is invalid.', false);
      return { ok: true, item };
    }

    const { data: inserted, error: insertError } = await client
      .from('want_list_items')
      .insert({
        want_list_id: listId,
        card_id: cardId,
        quantity: addQty,
        target_set: input.setCode,
        target_rarity: input.rarity,
        acquired: false,
        ...(input.note ? { note: input.note } : {}),
        ...(input.purchasePrice !== undefined ? { purchase_price: input.purchasePrice } : {}),
        ...(input.condition != null ? { condition: input.condition } : {}),
      })
      .select(
        WANT_LIST_ITEM_SELECT,
      )
      .single();

    if (insertError || !inserted) return storeError(insertError?.message || 'Could not add to list.');
    const parsedInserted = itemRowSchema.safeParse(inserted);
    if (!parsedInserted.success) return storeError('List data is invalid.', false);
    const item = rowToItem(parsedInserted.data);
    if (!item) return storeError('List data is invalid.', false);
    return { ok: true, item };
  } catch {
    return storeError('Could not update list.');
  }
}

export async function removeOneSavedWantListCardCopy(
  listId: string,
  cardId: number,
  clientOverride?: SupabaseClient | null,
): Promise<DeckStoreResult> {
  const loaded = await loadSavedWantList(listId, clientOverride);
  if (!loaded.ok) return loaded;
  const item = loaded.list.items.find((entry) => entry.cardId === cardId && !entry.acquiredAt);
  if (!item) return notFound();

  if (item.quantity > 1) {
    return updateSavedWantListItem(listId, item.id, { quantity: item.quantity - 1 }, clientOverride);
  }
  return removeSavedWantListItem(listId, item.id, clientOverride);
}

export async function removeSavedWantListItem(
  listId: string,
  itemId: string,
  clientOverride?: SupabaseClient | null,
): Promise<DeckStoreResult> {
  const client = resolveClient(clientOverride);
  if (!client) return unauthorized();

  try {
    const { data, error } = await client
      .from('want_list_items')
      .delete()
      .eq('id', itemId)
      .eq('want_list_id', listId)
      .select('id');

    if (error) return storeError(error.message || 'Could not remove list item.');
    if (!data?.length) return notFound();
    return { ok: true };
  } catch {
    return storeError('Could not remove list item.');
  }
}

export async function checkOffSavedWantListItem(options: {
  listId: string;
  itemId: string;
  addToCollection: boolean;
  copyPurchasePrice: boolean;
  clientOverride?: SupabaseClient | null;
}): Promise<DeckStoreResult> {
  const loaded = await loadSavedWantList(options.listId, options.clientOverride);
  if (!loaded.ok) return loaded;
  const item = loaded.list.items.find((entry) => entry.id === options.itemId);
  if (!item || item.acquiredAt) return notFound();

  const client = resolveClient(options.clientOverride);
  if (!client) return unauthorized();

  const { error } = await client
    .from('want_list_items')
    .update({ acquired: true })
    .eq('id', options.itemId)
    .eq('want_list_id', options.listId);

  if (error) return storeError(error.message || 'Could not check off item.');

  if (options.addToCollection) {
    const added = await addOrIncrementSavedCollectionItem(
      {
        cardId: item.cardId,
        setCode: item.setCode,
        rarity: item.rarity,
        quantity: item.quantity,
        ...(options.copyPurchasePrice && item.purchasePrice != null
          ? { purchasePrice: item.purchasePrice }
          : {}),
        ...(item.condition != null ? { condition: item.condition } : {}),
      },
      options.clientOverride,
    );
    if (!added.ok) return added;
  }

  return { ok: true };
}

export async function updateSavedWantListItem(
  listId: string,
  itemId: string,
  patch: WantListItemUpdate,
  clientOverride?: SupabaseClient | null,
): Promise<DeckStoreResult> {
  const client = resolveClient(clientOverride);
  if (!client) return unauthorized();

  const update: Record<string, unknown> = {};
  if (patch.quantity !== undefined) update.quantity = patch.quantity;
  if (patch.note !== undefined) update.note = patch.note;
  if (patch.purchasePrice !== undefined) update.purchase_price = patch.purchasePrice;
  if (patch.condition !== undefined) update.condition = patch.condition;
  if (patch.variantEu !== undefined) update.variant_eu = patch.variantEu;
  if (patch.variant1st !== undefined) update.variant_1st = patch.variant1st;
  if (patch.variantFaded !== undefined) update.variant_faded = patch.variantFaded;
  if (patch.myValue !== undefined) update.my_value = patch.myValue;
  if (patch.acquiredAt !== undefined) update.acquired = patch.acquiredAt != null;

  if (patch.quantity !== undefined && patch.quantity <= 0) {
    return removeSavedWantListItem(listId, itemId, clientOverride);
  }

  if (Object.keys(update).length === 0) return { ok: true };

  try {
    const { data, error } = await client
      .from('want_list_items')
      .update(update)
      .eq('id', itemId)
      .eq('want_list_id', listId)
      .select('id');
    if (error) return storeError(error.message || 'Could not update list item.');
    if (!data?.length) return notFound();
    return { ok: true };
  } catch {
    return storeError('Could not update list item.');
  }
}