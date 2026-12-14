import { expect, test } from '@playwright/test';

import { encodeYdk } from '../src/exportCodec/ydk.ts';

const DARK_MAGICIAN = 46986420;
const MONSTER_REBORN = 83764719;

const IMPORT_YDK = encodeYdk({
  main: [DARK_MAGICIAN, MONSTER_REBORN],
  extra: [],
  side: [],
  skillId: null,
});

test.describe('Deck YDK import and export', () => {
  test('imports a YDK file and downloads a matching export', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        'otcp:guest-deck-drafts:v1',
        JSON.stringify({
          version: 2,
          drafts: [
            {
              id: 'ydk-roundtrip',
              name: 'YDK roundtrip',
              formatId: 'advanced',
              main: [],
              extra: [],
              side: [],
              updatedAt: '2026-11-12T00:00:00.000Z',
            },
          ],
        }),
      );
    });

    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/otcp/decks/edit/ydk-roundtrip');
    await expect(page.getByRole('heading', { name: 'Main' })).toBeVisible({ timeout: 15_000 });

    await page.locator('input[type="file"][accept*=".ydk"]').setInputFiles({
      name: 'import.ydk',
      mimeType: 'text/plain',
      buffer: Buffer.from(IMPORT_YDK),
    });

    await expect(page.getByTestId('deck-editor-message')).toHaveText('Imported deck from YDK.');
    await expect(
      page.getByTestId('deck-zone-main').getByText('Dark Magician'),
    ).toBeVisible();
    await expect(
      page.getByTestId('deck-zone-main').getByText('Monster Reborn'),
    ).toBeVisible();

    await page.getByRole('button', { name: 'Export' }).click();
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('menuitem', { name: 'Download YDK file' }).click(),
    ]);

    expect(download.suggestedFilename()).toBe('YDK roundtrip.ydk');
    const path = await download.path();
    expect(path).toBeTruthy();
    const exported = await download.createReadStream();
    const chunks: Buffer[] = [];
    for await (const chunk of exported) {
      chunks.push(Buffer.from(chunk));
    }
    const text = Buffer.concat(chunks).toString('utf8');
    expect(text).toContain(String(DARK_MAGICIAN));
    expect(text).toContain(String(MONSTER_REBORN));
    expect(text).toContain('#main');
    expect(text).toContain('!side');
  });
});