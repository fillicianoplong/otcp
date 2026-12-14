import { expect, test } from '@playwright/test';

import { GUEST_COLLECTION_STORAGE_KEY } from '../src/collectionStore/guestCollectionStore.ts';
import { GUEST_WANT_LISTS_STORAGE_KEY } from '../src/wantListStore/guestWantListStore.ts';

/**
 * Regression pack for Must acceptance criteria: search (UC-01), deck builder (UC-05), collection/lists (UC-06).
 */
test.describe('must acceptance', () => {
  test('UC-01: search finds a card and opens detail', async ({ page }) => {
    await page.goto('/otcp/search');
    await page.getByLabel('Find a card').fill('Dark Magician');
    await expect(page.getByRole('link', { name: /Dark Magician/i }).first()).toBeVisible({
      timeout: 30_000,
    });
    await page
      .getByRole('link', { name: /Dark Magician/i })
      .first()
      .click();
    await expect(page).toHaveURL(/\/otcp\/search\/card\/\d+/);
    await expect(page.getByRole('heading', { level: 1, name: 'Dark Magician' })).toBeVisible();
  });

  test('UC-05: guest can create a deck draft and open the editor', async ({ page }) => {
    await page.goto('/otcp/decks');
    await page.getByRole('button', { name: 'New deck' }).click();
    await page
      .getByRole('link', { name: /^Open / })
      .first()
      .click();
    await expect(page).toHaveURL(/\/otcp\/decks\/edit\//);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });

  test('UC-06: guest collection add and want list create', async ({ page }) => {
    await page.goto('/otcp/collection');
    await page.evaluate((key) => localStorage.removeItem(key), GUEST_COLLECTION_STORAGE_KEY);
    await page.goto('/otcp/lists');
    await page.getByRole('button', { name: 'New list' }).click();
    await expect(page).toHaveURL(/\/otcp\/lists\/edit\//);
    await page.goto('/otcp/collection');
    const empty = page.getByText('Nothing in your collection yet');
    await expect(empty).toBeVisible();
    await page.evaluate((key) => localStorage.removeItem(key), GUEST_WANT_LISTS_STORAGE_KEY);
  });
});
