import { z } from 'zod';

import { printingKey } from '../collectionStore/printingFromCard.ts';
import { readLocalStorageString, writeLocalStorageString } from '../shared/safeLocalStorage.ts';
import type {
  GuestWantList,
  WantListItem,
  WantListItemInput,
  WantListItemUpdate,
} from './types.ts';

export const GUEST_WANT_LISTS_STORAGE_KEY = 'otcp:guest-want-lists:v1';
export const GUEST_WANT_LISTS_STORAGE_VERSION = 1;

const itemSchema = z.object({
  id: z.string().min(1),
  cardId: z.number().int().positive(),
  quantity: z.number().int().positive(),
  setCode: z.string().min(1),
  rarity: z.string().min(1),
  note: z.string().optional(),
  purchasePrice: z.number().nullable().optional(),
  condition: z.enum(['nm', 'lp', 'mp', 'hp', 'dmg']).nullable().optional(),
  variantEu: z.boolean().optional(),
  variant1st: z.boolean().optional(),
  variantFaded: z.boolean().optional(),
  myValue: z.number().nullable().optional(),
  acquiredAt: z.string().nullable().optional(),
  updatedAt: z.string().min(1),
});

const listSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  items: z.array(itemSchema),
  updatedAt: z.string().min(1),
});

const envelopeSchema = z.object({
  version: z.literal(GUEST_WANT_LISTS_STORAGE_VERSION),
  lists: z.array(listSchema),
});

type Envelope = {
  version: typeof GUEST_WANT_LISTS_STORAGE_VERSION;
  lists: GuestWantList[];
};

function newId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

function readEnvelope(): Envelope {
  const raw = readLocalStorageString(GUEST_WANT_LISTS_STORAGE_KEY);
  if (!raw) {
    return { version: GUEST_WANT_LISTS_STORAGE_VERSION, lists: [] };
  }
  try {
    const parsed = envelopeSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) {
      return { version: GUEST_WANT_LISTS_STORAGE_VERSION, lists: [] };
    }
    return parsed.data;
  } catch {
    return { version: GUEST_WANT_LISTS_STORAGE_VERSION, lists: [] };
  }
}

function writeEnvelope(envelope: Envelope): void {
  writeLocalStorageString(GUEST_WANT_LISTS_STORAGE_KEY, JSON.stringify(envelope));
}

const listeners = new Set<() => void>();
let cachedLists: GuestWantList[] | null = null;

function invalidateListsCache(): void {
  cachedLists = null;
}

export function subscribeGuestWantLists(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notify(): void {
  invalidateListsCache();
  for (const listener of listeners) {
    listener();
  }
}

function sortedLists(lists: GuestWantList[]): GuestWantList[] {
  return [...lists].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function listGuestWantLists(): GuestWantList[] {
  if (cachedLists) {
    return cachedLists;
  }
  cachedLists = sortedLists(readEnvelope().lists);
  return cachedLists;
}

export function getGuestWantList(id: string): GuestWantList | null {
  return listGuestWantLists().find((list) => list.id === id) ?? null;
}

export function createGuestWantList(name = 'Untitled list'): GuestWantList {
  const envelope = readEnvelope();
  const created: GuestWantList = {
    id: newId('list'),
    name: name.trim() || 'Untitled list',
    items: [],
    updatedAt: nowIso(),
  };
  envelope.lists.push(created);
  writeEnvelope(envelope);
  notify();
  return created;
}

export function renameGuestWantList(id: string, name: string): GuestWantList | null {
  const envelope = readEnvelope();
  const list = envelope.lists.find((entry) => entry.id === id);
  if (!list) return null;
  list.name = name.trim() || list.name;
  list.updatedAt = nowIso();
  writeEnvelope(envelope);
  notify();
  return list;
}

export function deleteGuestWantList(id: string): boolean {
  const envelope = readEnvelope();
  const next = envelope.lists.filter((list) => list.id !== id);
  if (next.length === envelope.lists.length) return false;
  writeEnvelope({ ...envelope, lists: next });
  notify();
  return true;
}

export function wantListQuantityForCard(list: GuestWantList, cardId: number): number {
  return list.items
    .filter((item) => item.cardId === cardId && !item.acquiredAt)
    .reduce((sum, item) => sum + item.quantity, 0);
}

export function addOrIncrementWantListItem(
  listId: string,
  input: WantListItemInput,
): WantListItem | null {
  const envelope = readEnvelope();
  const list = envelope.lists.find((entry) => entry.id === listId);
  if (!list) return null;

  const key = printingKey(input.setCode, input.rarity);
  const existing = list.items.find(
    (item) =>
      !item.acquiredAt &&
      item.cardId === input.cardId &&
      printingKey(item.setCode, item.rarity) === key,
  );
  const addQty = input.quantity ?? 1;
  const updatedAt = nowIso();

  if (existing) {
    existing.quantity += addQty;
    existing.updatedAt = updatedAt;
    if (input.note !== undefined) existing.note = input.note;
    if (input.purchasePrice !== undefined) existing.purchasePrice = input.purchasePrice;
    list.updatedAt = updatedAt;
    writeEnvelope(envelope);
    notify();
    return existing;
  }

  const created: WantListItem = {
    id: newId('wli'),
    cardId: input.cardId,
    quantity: addQty,
    setCode: input.setCode,
    rarity: input.rarity,
    updatedAt,
    ...(input.note ? { note: input.note } : {}),
    ...(input.purchasePrice !== undefined ? { purchasePrice: input.purchasePrice } : {}),
    ...(input.condition != null ? { condition: input.condition } : {}),
  };
  list.items.push(created);
  list.updatedAt = updatedAt;
  writeEnvelope(envelope);
  notify();
  return created;
}

export function updateWantListItem(
  listId: string,
  itemId: string,
  patch: WantListItemUpdate,
): WantListItem | null {
  const envelope = readEnvelope();
  const list = envelope.lists.find((entry) => entry.id === listId);
  if (!list) return null;
  const item = list.items.find((entry) => entry.id === itemId);
  if (!item) return null;

  if (patch.quantity !== undefined) {
    if (patch.quantity <= 0) {
      list.items = list.items.filter((entry) => entry.id !== itemId);
      list.updatedAt = nowIso();
      writeEnvelope(envelope);
      notify();
      return null;
    }
    item.quantity = patch.quantity;
  }
  if (patch.note !== undefined) item.note = patch.note ?? undefined;
  if (patch.purchasePrice !== undefined) item.purchasePrice = patch.purchasePrice;
  if (patch.condition !== undefined) item.condition = patch.condition;
  if (patch.variantEu !== undefined) item.variantEu = patch.variantEu;
  if (patch.variant1st !== undefined) item.variant1st = patch.variant1st;
  if (patch.variantFaded !== undefined) item.variantFaded = patch.variantFaded;
  if (patch.myValue !== undefined) item.myValue = patch.myValue;
  if (patch.acquiredAt !== undefined) item.acquiredAt = patch.acquiredAt;
  item.updatedAt = nowIso();
  list.updatedAt = item.updatedAt;
  writeEnvelope(envelope);
  notify();
  return item;
}

export function removeWantListItem(listId: string, itemId: string): boolean {
  const envelope = readEnvelope();
  const list = envelope.lists.find((entry) => entry.id === listId);
  if (!list) return false;
  const next = list.items.filter((item) => item.id !== itemId);
  if (next.length === list.items.length) return false;
  list.items = next;
  list.updatedAt = nowIso();
  writeEnvelope(envelope);
  notify();
  return true;
}

export function removeOneWantListCardCopy(listId: string, cardId: number): boolean {
  const envelope = readEnvelope();
  const list = envelope.lists.find((entry) => entry.id === listId);
  if (!list) return false;
  const item = list.items.find((entry) => entry.cardId === cardId && !entry.acquiredAt);
  if (!item) return false;
  if (item.quantity > 1) {
    item.quantity -= 1;
    item.updatedAt = nowIso();
  } else {
    list.items = list.items.filter((entry) => entry.id !== item.id);
  }
  list.updatedAt = nowIso();
  writeEnvelope(envelope);
  notify();
  return true;
}

export function clearGuestWantListsStorage(): void {
  writeLocalStorageString(GUEST_WANT_LISTS_STORAGE_KEY, '');
  notify();
}
