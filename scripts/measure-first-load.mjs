/**
 * Prints first-load timing for the production preview at /otcp/search (shell + catalog ready).
 * Usage: node scripts/measure-first-load.mjs [baseURL]
 */
import { chromium } from '@playwright/test';

const baseURL = process.argv[2] ?? 'http://127.0.0.1:4173';

const browser = await chromium.launch();
const page = await browser.newPage();
const started = Date.now();
await page.goto(`${baseURL}/otcp/search`, { waitUntil: 'networkidle', timeout: 120_000 });
await page.getByRole('heading', { name: 'Search', level: 1 }).waitFor({ state: 'visible' });
const readyMs = Date.now() - started;
const timing = await page.evaluate(() => {
  const nav = performance.getEntriesByType('navigation')[0];
  return {
    domContentLoadedMs: nav.domContentLoadedEventEnd,
    loadEventMs: nav.loadEventEnd,
  };
});
const resources = await page.evaluate(() =>
  performance.getEntriesByType('resource').reduce(
    (acc, entry) => {
      acc.transfer += entry.transferSize ?? 0;
      acc.count += 1;
      return acc;
    },
    { transfer: 0, count: 0 },
  ),
);
console.log(
  JSON.stringify(
    {
      baseURL,
      path: '/otcp/search',
      searchReadyMs: readyMs,
      ...timing,
      resourceTransferBytes: resources.transfer,
      resourceCount: resources.count,
    },
    null,
    2,
  ),
);
await browser.close();
