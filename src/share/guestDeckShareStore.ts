import { z } from 'zod';

import { getGuestDeckDraft } from '../deckStore/guestDeckDraftStore.ts';
import type { GuestDeckDraft } from '../deckStore/types.ts';
import { readLocalStorageString, writeLocalStorageString } from '../shared/safeLocalStorage.ts';

export const GUEST_DECK_SHARE_STORAGE_KEY = 'otcp:guest-deck-shares:v1';
export const GUEST_DECK_SHARE_STORAGE_VERSION = 1;

const draftSchema = z.object({
  id: z.string(),
  name: z.string(),
  formatId: z.string(),
  main: z.array(z.number()),
  extra: z.array(z.number()),
  side: z.array(z.number()),
  genesysCap: z.number().optional(),
  skillId: z.number().nullable().optional(),
  updatedAt: z.string(),
});

const shareSchema = z.object({
  token: z.string().min(16),
  deck: draftSchema,
  createdAt: z.string(),
  revokedAt: z.string().nullable().optional(),
});

const envelopeSchema = z.object({
  version: z.literal(GUEST_DECK_SHARE_STORAGE_VERSION),
  shares: z.array(shareSchema),
});

type GuestDeckShareRecord = {
  token: string;
  deck: GuestDeckDraft;
  createdAt: string;
  revokedAt?: string | null;
};

function readShares(): GuestDeckShareRecord[] {
  const raw = readLocalStorageString(GUEST_DECK_SHARE_STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = envelopeSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return [];
    return parsed.data.shares as GuestDeckShareRecord[];
  } catch {
    return [];
  }
}

function writeShares(shares: GuestDeckShareRecord[]): void {
  writeLocalStorageString(
    GUEST_DECK_SHARE_STORAGE_KEY,
    JSON.stringify({ version: GUEST_DECK_SHARE_STORAGE_VERSION, shares }),
  );
}

function newToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function createGuestDeckShare(draftId: string): { token: string; urlPath: string } | null {
  const deck = getGuestDeckDraft(draftId);
  if (!deck) return null;
  const token = newToken();
  const shares = readShares().filter((share) => share.deck.id !== draftId || !share.revokedAt);
  shares.push({
    token,
    deck: JSON.parse(JSON.stringify(deck)) as GuestDeckDraft,
    createdAt: new Date().toISOString(),
    revokedAt: null,
  });
  writeShares(shares);
  return { token, urlPath: `/share/${token}` };
}

export function revokeGuestDeckShare(token: string): boolean {
  const shares = readShares();
  const share = shares.find((entry) => entry.token === token);
  if (!share || share.revokedAt) return false;
  share.revokedAt = new Date().toISOString();
  writeShares(shares);
  return true;
}

export function readGuestDeckShare(token: string): GuestDeckDraft | null {
  const share = readShares().find((entry) => entry.token === token);
  if (!share || share.revokedAt) return null;
  return share.deck;
}
