import { z } from 'zod';

import { readLocalStorageString, writeLocalStorageString } from '../shared/safeLocalStorage.ts';
import { printingKey } from './printingFromCard.ts';
import type { CollectionItem, CollectionItemInput, CollectionItemUpdate } from './types.ts';

export const GUEST_COLLECTION_STORAGE_KEY = 'otcp:guest-collection:v1';
export const GUEST_COLLECTION_STORAGE_VERSION = 1;

const itemSchema = z.object({
  id: z.string().min(1),
  cardId: z.number().int().positive(),
  quantity: z.number().int().positive(),
  setCode: z.string().min(1),
  rarity: z.string().min(1),
  purchasePrice: z.number().nullable().optional(),
  condition: z.enum(['nm', 'lp', 'mp', 'hp', 'dmg']).nullable().optional(),
  variantEu: z.boolean().optional(),
  variant1st: z.boolean().optional(),
  variantFaded: z.boolean().optional(),
  myValue: z.number().nullable().optional(),
  note: z.string().optional(),
  updatedAt: z.string().min(1),
});

const envelopeSchema = z.object({
  version: z.literal(GUEST_COLLECTION_STORAGE_VERSION),
  items: z.array(itemSchema),
});

type Envelope = {
  version: typeof GUEST_COLLECTION_STORAGE_VERSION;
  items: CollectionItem[];
};

function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `col-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

function readEnvelope(): Envelope {
  const raw = readLocalStorageString(GUEST_COLLECTION_STORAGE_KEY);
  if (!raw) {
    return { version: GUEST_COLLECTION_STORAGE_VERSION, items: [] };
  }
  try {
    const parsed = envelopeSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) {
      return { version: GUEST_COLLECTION_STORAGE_VERSION, items: [] };
    }
    return parsed.data;
  } catch {
    return { version: GUEST_COLLECTION_STORAGE_VERSION, items: [] };
  }
}

function writeEnvelope(envelope: Envelope): void {
  writeLocalStorageString(GUEST_COLLECTION_STORAGE_KEY, JSON.stringify(envelope));
}

const listeners = new Set<() => void>();
let cachedList: CollectionItem[] | null = null;

function invalidateListCache(): void {
  cachedList = null;
}

export function subscribeGuestCollection(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notify(): void {
  invalidateListCache();
  for (const listener of listeners) {
    listener();
  }
}

export function listGuestCollectionItems(): CollectionItem[] {
  if (cachedList) {
    return cachedList;
  }
  cachedList = [...readEnvelope().items];
  return cachedList;
}

export function ownedCountForCard(cardId: number): number {
  return readEnvelope()
    .items.filter((item) => item.cardId === cardId)
    .reduce((sum, item) => sum + item.quantity, 0);
}

export function addOrIncrementCollectionItem(input: CollectionItemInput): CollectionItem {
  const envelope = readEnvelope();
  const key = printingKey(input.setCode, input.rarity);
  const existing = envelope.items.find(
    (item) => item.cardId === input.cardId && printingKey(item.setCode, item.rarity) === key,
  );
  const addQty = input.quantity ?? 1;
  const updatedAt = nowIso();

  if (existing) {
    existing.quantity += addQty;
    existing.updatedAt = updatedAt;
    if (input.purchasePrice !== undefined) existing.purchasePrice = input.purchasePrice;
    if (input.note !== undefined) existing.note = input.note;
    writeEnvelope(envelope);
    notify();
    return existing;
  }

  const created: CollectionItem = {
    id: newId(),
    cardId: input.cardId,
    quantity: addQty,
    setCode: input.setCode,
    rarity: input.rarity,
    updatedAt,
    ...(input.purchasePrice !== undefined ? { purchasePrice: input.purchasePrice } : {}),
    ...(input.condition != null ? { condition: input.condition } : {}),
    ...(input.variantEu ? { variantEu: true } : {}),
    ...(input.variant1st ? { variant1st: true } : {}),
    ...(input.variantFaded ? { variantFaded: true } : {}),
    ...(input.myValue !== undefined ? { myValue: input.myValue } : {}),
    ...(input.note ? { note: input.note } : {}),
  };
  envelope.items.push(created);
  writeEnvelope(envelope);
  notify();
  return created;
}

export function updateGuestCollectionItem(
  id: string,
  patch: CollectionItemUpdate,
): CollectionItem | null {
  const envelope = readEnvelope();
  const item = envelope.items.find((entry) => entry.id === id);
  if (!item) return null;
  if (patch.quantity !== undefined) {
    if (patch.quantity <= 0) {
      envelope.items = envelope.items.filter((entry) => entry.id !== id);
      writeEnvelope(envelope);
      notify();
      return null;
    }
    item.quantity = patch.quantity;
  }
  if (patch.purchasePrice !== undefined) item.purchasePrice = patch.purchasePrice;
  if (patch.condition !== undefined) item.condition = patch.condition;
  if (patch.variantEu !== undefined) item.variantEu = patch.variantEu;
  if (patch.variant1st !== undefined) item.variant1st = patch.variant1st;
  if (patch.variantFaded !== undefined) item.variantFaded = patch.variantFaded;
  if (patch.myValue !== undefined) item.myValue = patch.myValue;
  if (patch.note !== undefined) item.note = patch.note ?? undefined;
  item.updatedAt = nowIso();
  writeEnvelope(envelope);
  notify();
  return item;
}

export function removeGuestCollectionItem(id: string): boolean {
  const envelope = readEnvelope();
  const next = envelope.items.filter((entry) => entry.id !== id);
  if (next.length === envelope.items.length) return false;
  writeEnvelope({ ...envelope, items: next });
  notify();
  return true;
}

export function clearGuestCollectionStorage(): void {
  writeLocalStorageString(GUEST_COLLECTION_STORAGE_KEY, '');
  notify();
}
