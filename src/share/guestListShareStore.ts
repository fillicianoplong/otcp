import { z } from 'zod';

import { readLocalStorageString, writeLocalStorageString } from '../shared/safeLocalStorage.ts';
import { getGuestWantList } from '../wantListStore/guestWantListStore.ts';
import type { GuestWantList } from '../wantListStore/types.ts';

export const GUEST_LIST_SHARE_STORAGE_KEY = 'otcp:guest-list-shares:v1';
export const GUEST_LIST_SHARE_STORAGE_VERSION = 1;

const listSchema = z.object({
  id: z.string(),
  name: z.string(),
  items: z.array(z.unknown()),
  updatedAt: z.string(),
});

const shareSchema = z.object({
  token: z.string().min(16),
  list: listSchema,
  createdAt: z.string(),
  revokedAt: z.string().nullable().optional(),
});

const envelopeSchema = z.object({
  version: z.literal(GUEST_LIST_SHARE_STORAGE_VERSION),
  shares: z.array(shareSchema),
});

type GuestListShareRecord = {
  token: string;
  list: GuestWantList;
  createdAt: string;
  revokedAt?: string | null;
};

function readShares(): GuestListShareRecord[] {
  const raw = readLocalStorageString(GUEST_LIST_SHARE_STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = envelopeSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return [];
    return parsed.data.shares as GuestListShareRecord[];
  } catch {
    return [];
  }
}

function writeShares(shares: GuestListShareRecord[]): void {
  writeLocalStorageString(
    GUEST_LIST_SHARE_STORAGE_KEY,
    JSON.stringify({ version: GUEST_LIST_SHARE_STORAGE_VERSION, shares }),
  );
}

function newToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function createGuestListShare(listId: string): { token: string; urlPath: string } | null {
  const list = getGuestWantList(listId);
  if (!list) return null;
  const token = newToken();
  const shares = readShares().filter((share) => share.list.id !== listId || !share.revokedAt);
  shares.push({
    token,
    list: JSON.parse(JSON.stringify(list)) as GuestWantList,
    createdAt: new Date().toISOString(),
    revokedAt: null,
  });
  writeShares(shares);
  return { token, urlPath: `/share/${token}` };
}

export function revokeGuestListShare(token: string): boolean {
  const shares = readShares();
  const share = shares.find((entry) => entry.token === token);
  if (!share || share.revokedAt) return false;
  share.revokedAt = new Date().toISOString();
  writeShares(shares);
  return true;
}

export function readGuestListShare(token: string): GuestWantList | null {
  const share = readShares().find((entry) => entry.token === token);
  if (!share || share.revokedAt) return null;
  return share.list;
}

export function clearGuestListShareStorage(): void {
  writeLocalStorageString(GUEST_LIST_SHARE_STORAGE_KEY, '');
}
