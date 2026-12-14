import { expect, test } from '@playwright/test';

import { SEARCH_PAGE, scrollUntilVisible } from './helpers/searchAllArt.ts';

test.describe('Collection add', () => {
  test('adds a card from search and shows it on Collection', async ({ page }) => {
    await page.goto(SEARCH_PAGE);
    const darkMagician = page.getByRole('link', { name: 'Dark Magician', exact: true });
    await scrollUntilVisible(page, darkMagician);

    const row = darkMagician.locator('xpath=ancestor::li[1]');
    await row.getByRole('button', { name: 'Add Dark Magician to collection' }).click();

    await page.goto('/otcp/collection');
    await expect(page.getByRole('heading', { name: 'Collection', level: 1 })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Dark Magician' })).toBeVisible();
    await expect(page.getByRole('table', { name: 'Collection' })).toContainText('1');
  });

  test('adds a card from card detail', async ({ page }) => {
    await page.goto('/otcp/search/card/46986420');
    await expect(page.getByRole('heading', { name: 'Dark Magician', level: 1 })).toBeVisible({
      timeout: 15_000,
    });

    await page.getByRole('button', { name: 'Add to collection' }).click();
    await expect(page.getByRole('status')).toContainText('Added one Dark Magician');

    await page.goto('/otcp/collection');
    await expect(page.getByRole('link', { name: 'Dark Magician' })).toBeVisible();
  });
});