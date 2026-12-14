import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const PRIMARY_PATHS = [
  '/otcp/search',
  '/otcp/formats',
  '/otcp/decks',
  '/otcp/collection',
  '/otcp/lists',
  '/otcp/about',
  '/otcp/notices',
] as const;

async function expectNoAxeViolations(path: string, page: import('@playwright/test').Page) {
  await page.goto(path);
  await page.getByRole('main').waitFor({ state: 'visible' });
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
    .disableRules(['color-contrast'])
    .analyze();
  expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
}

test.describe('accessibility', () => {
  for (const path of PRIMARY_PATHS) {
    test(`axe clean on ${path}`, async ({ page }) => {
      await expectNoAxeViolations(path, page);
    });
  }

  test('keyboard: skip link reaches main content', async ({ page }) => {
    await page.goto('/otcp/search');
    const skip = page.getByRole('link', { name: 'Skip to main content' });
    await skip.focus();
    await expect(skip).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('#main-content')).toBeFocused();
  });

  test('keyboard: primary nav reaches Search without a pointer', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/otcp/decks');
    await page.keyboard.press('Tab');
    const nav = page.getByRole('navigation', { name: 'Primary' });
    await nav.getByRole('link', { name: 'Search' }).focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/otcp\/search$/);
    await expect(page.getByRole('heading', { name: 'Search', level: 1 })).toBeVisible();
  });
});
