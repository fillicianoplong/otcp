import { expect, test } from '@playwright/test';

import { scrollUntilVisible, searchPath } from './helpers/searchAllArt.ts';

test.describe('Collection add', () => {
  test('adds a card from search and shows it on Collection', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(searchPath('Dark Magician'));
    await page.getByRole('button', { name: 'Table view' }).click();
    const addButton = page.getByRole('button', { name: 'Add Dark Magician to collection' });
    await scrollUntilVisible(page, addButton);
    await addButton.click();
    await page.waitForFunction(() => {
      const raw = localStorage.getItem('otcp:guest-collection:v1');
      return raw != null && raw.includes('46986420');
    });

    await page.goto('/otcp/collection');
    await expect(page.getByRole('heading', { name: 'Collection', level: 1 })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByRole('table', { name: 'Collection' })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('table', { name: 'Collection' })).toContainText('Dark Magician', {
      timeout: 30_000,
    });
    await expect(page.getByRole('table', { name: 'Collection' })).toContainText('1');
  });

  test('adds a card from card detail', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/otcp/search/card/46986420');
    await expect(page.getByRole('heading', { name: 'Dark Magician', level: 1 })).toBeVisible({
      timeout: 15_000,
    });

    await page.getByRole('button', { name: 'Add to collection' }).click();
    await expect(page.getByRole('status')).toContainText('Added one Dark Magician');
    await page.waitForFunction(() => {
      const raw = localStorage.getItem('otcp:guest-collection:v1');
      return raw != null && raw.includes('46986420');
    });

    await page.goto('/otcp/collection');
    await expect(page.getByRole('table', { name: 'Collection' })).toContainText('Dark Magician', {
      timeout: 30_000,
    });
  });
});
