/**
 * @vitest-environment jsdom
 */
import { afterEach, describe, expect, it } from 'vitest';

import { createGuestDeckDraft } from '../../src/deckStore/guestDeckDraftStore.ts';
import {
  createGuestDeckShare,
  readGuestDeckShare,
  revokeGuestDeckShare,
  GUEST_DECK_SHARE_STORAGE_KEY,
} from '../../src/share/guestDeckShareStore.ts';

afterEach(() => {
  localStorage.clear();
});

describe('guestDeckShareStore', () => {
  it('snapshots a deck for read-only sharing', () => {
    const draft = createGuestDeckDraft({ name: 'Shared deck' });
    const link = createGuestDeckShare(draft.id);
    expect(link?.urlPath).toMatch(/^\/share\//);
    const token = link!.urlPath.split('/').pop()!;
    const shared = readGuestDeckShare(token);
    expect(shared?.name).toBe('Shared deck');
    expect(revokeGuestDeckShare(token)).toBe(true);
    expect(readGuestDeckShare(token)).toBeNull();
    expect(localStorage.getItem(GUEST_DECK_SHARE_STORAGE_KEY)).toBeTruthy();
  });
});
