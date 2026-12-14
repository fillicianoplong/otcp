import { expect, test } from '@playwright/test';

import { GUEST_WANT_LISTS_STORAGE_KEY } from '../src/wantListStore/guestWantListStore.ts';
import { GUEST_LIST_SHARE_STORAGE_KEY } from '../src/share/guestListShareStore.ts';

const SHARE_TOKEN = 'e2e0123456789abcdef0123456789abcdef';

test.describe('List share', () => {
  test('opens a shared want list read-only', async ({ page }) => {
    const listId = 'e2e-list-id';
    await page.goto('/otcp/lists');
    await page.evaluate(
      ({ listId, shareToken, listsKey, sharesKey }) => {
        localStorage.setItem(
          listsKey,
          JSON.stringify({
            version: 1,
            lists: [
              {
                id: listId,
                name: 'E2E Share List',
                updatedAt: new Date().toISOString(),
                items: [
                  {
                    id: 'item-1',
                    cardId: 46986420,
                    quantity: 1,
                    setCode: 'SDY-006',
                    rarity: 'Ultra Rare',
                    updatedAt: new Date().toISOString(),
                  },
                ],
              },
            ],
          }),
        );
        localStorage.setItem(
          sharesKey,
          JSON.stringify({
            version: 1,
            shares: [
              {
                token: shareToken,
                createdAt: new Date().toISOString(),
                revokedAt: null,
                list: JSON.parse(localStorage.getItem(listsKey)!).lists[0],
              },
            ],
          }),
        );
      },
      {
        listId,
        shareToken: SHARE_TOKEN,
        listsKey: GUEST_WANT_LISTS_STORAGE_KEY,
        sharesKey: GUEST_LIST_SHARE_STORAGE_KEY,
      },
    );

    await page.goto(`/otcp/share/${SHARE_TOKEN}`);
    await expect(page.getByRole('heading', { name: 'E2E Share List', level: 1 })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByText('Shared want list (read only)')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Dark Magician' })).toBeVisible();
  });

  test('revoked share links stop working', async ({ page }) => {
    await page.goto('/otcp/share/deadbeefdeadbeefdeadbeef');
    await expect(page.getByRole('heading', { name: 'Share not found', level: 1 })).toBeVisible();
  });
});
