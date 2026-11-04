import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';

/** TASK-011: every built-in language renders, the page fetches only its own pack, a missing pack falls back to English. */

const pack = (lang: string) =>
  JSON.parse(readFileSync(join(process.cwd(), 'src/translations', `${lang}.json`), 'utf8')) as {
    consentTitle: string;
    acceptAll: string;
    rejectAll: string;
    preferences: string;
  };

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
});

const LANGS = ['en', 'sl', 'de', 'hr', 'it', 'fr', 'es', 'pt', 'nl', 'da', 'pl', 'cs', 'sk', 'hu', 'bg', 'uk', 'ru', 'el', 'sq'];

for (const lang of LANGS) {
  test(`banner in ${lang}`, async ({ page }) => {
    const packRequests: string[] = [];
    page.on('request', (r) => {
      if (r.url().includes('/dist/lang/')) packRequests.push(r.url().split('/dist/lang/')[1] ?? '');
    });
    await page.goto(`/demo/languages.html?lang=${lang}`);
    const t = pack(lang);
    const banner = page.locator('#cc-main .cm');
    await expect(banner.locator('.cm__title')).toHaveText(t.consentTitle);
    for (const label of [t.acceptAll, t.rejectAll, t.preferences]) {
      await expect(banner.getByRole('button', { name: label, exact: true })).toBeVisible();
    }
    // English is bundled; any other language fetches exactly its own pack.
    expect(packRequests).toEqual(lang === 'en' ? [] : [`${lang}.json`]);
  });
}

test('a pack that fails to load falls back to English and the page keeps working', async ({ page }) => {
  await page.route('**/dist/lang/pl.json', (route) => route.fulfill({ status: 404, body: 'nope' }));
  await page.goto('/demo/languages.html?lang=pl');
  const banner = page.locator('#cc-main .cm');
  await expect(banner.getByRole('button', { name: 'Reject all', exact: true })).toBeVisible();
  await banner.getByRole('button', { name: 'Reject all', exact: true }).click();
  await expect(banner).toBeHidden();
  const names = (await page.context().cookies()).map((c) => c.name);
  expect(names).toEqual(['kockica_consent']);
});
