import { expect, test } from '@playwright/test';

/** A site inside an editor's live preview (an iframe) shows no banner and runs nothing optional. */

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
});

test('framed page: no banner, no floating button, trackers stay blocked', async ({ page }) => {
  await page.goto('/demo/framed.html');
  const frame = page.frameLocator('#preview');
  await expect(frame.locator('body')).toContainText('Kockica');
  // Give the engine time to start (it would show the banner within this time on a top-level page).
  await page.waitForTimeout(1000);
  await expect(frame.locator('#cc-main .cm')).toHaveCount(0);
  await expect(frame.locator('.kockica-revisit')).toHaveCount(0);
  const child = page.frames().find((f) => f.url().endsWith('/demo/'));
  expect(await child!.evaluate(() => (window as unknown as { __analyticsLoaded?: boolean }).__analyticsLoaded)).toBeUndefined();
  expect((await page.context().cookies()).map((c) => c.name)).toEqual([]);
});

test('the same page on its own still shows the banner', async ({ page }) => {
  await page.goto('/demo/');
  await expect(page.locator('#cc-main .cm')).toBeVisible();
});
