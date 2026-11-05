import { expect, test, type Page } from '@playwright/test';

/**
 * ADR-025: Kockica asks again when the page offers a category the visitor has not been shown — e.g. marketing adds
 * Meta Pixel through GTM after the visitor already chose. No revision bump, no developer needed.
 */

const PIXEL_RAN = 'window.__pixelRan = true;';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
  await page.route('https://www.googletagmanager.com/**', (r) => r.fulfill({ contentType: 'text/javascript', body: '' }));
  await page.route('https://connect.facebook.net/**', (r) => r.fulfill({ contentType: 'text/javascript', body: PIXEL_RAN }));
});

const banner = (page: Page) => page.locator('#cc-main .cm');
const consentCookie = async (page: Page) => {
  const c = (await page.context().cookies()).find((x) => x.name === 'kockica_consent');
  return c ? (JSON.parse(decodeURIComponent(c.value)) as { categories: string[]; data?: { offered?: string[] } }) : null;
};
const logFor = async (page: Page, site: string) =>
  ((await (await page.request.get('/log')).json()) as Array<{ siteId: string; trigger: string; accepted: string[] }>).filter(
    (r) => r.siteId === site,
  );

test('a new category on the page asks again; previous choice stays, the new one starts off', async ({ page }) => {
  const site = `rc-accept-${test.info().project.name}`;
  await page.goto(`/demo/reconsent.html?site=${site}`);
  await page.getByRole('button', { name: 'Accept all', exact: true }).click();
  await expect(banner(page)).toBeHidden();
  expect((await consentCookie(page))?.data?.offered).toEqual(['necessary', 'analytics']);

  // Marketing adds Meta Pixel.
  await page.goto(`/demo/reconsent.html?site=${site}&pixel=1`);
  await expect(banner(page)).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { __pixelRan?: boolean }).__pixelRan)).toBeFalsy();

  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  const analytics = page.locator('#cc-main .pm input[value="analytics"]').first();
  const marketing = page.locator('#cc-main .pm input[value="marketing"]').first();
  await expect(analytics).toBeChecked();
  await expect(marketing).not.toBeChecked();
  await page.getByRole('button', { name: 'Accept all', exact: true }).last().click();

  await expect.poll(async () => (await consentCookie(page))?.categories).toContain('marketing');
  await expect.poll(async () => (await consentCookie(page))?.data?.offered).toEqual(['necessary', 'analytics', 'marketing']);
  await expect.poll(() => page.evaluate(() => (window as unknown as { __pixelRan?: boolean }).__pixelRan)).toBe(true);
  await expect.poll(async () => (await logFor(page, site)).map((r) => r.trigger)).toEqual(['first', 'reconsent']);

  // Seen now: not asked again.
  await page.goto(`/demo/reconsent.html?site=${site}&pixel=1`);
  await page.waitForTimeout(700);
  await expect(banner(page)).toBeHidden();
});

test('answering "Reject all" again without any change is remembered too', async ({ page }) => {
  const site = `rc-reject-${test.info().project.name}`;
  await page.goto(`/demo/reconsent.html?site=${site}`);
  await page.getByRole('button', { name: 'Reject all', exact: true }).click();
  await expect(banner(page)).toBeHidden();
  await expect.poll(async () => (await logFor(page, site)).map((r) => r.trigger)).toEqual(['first']);
  await page.goto(`/demo/reconsent.html?site=${site}&pixel=1`);
  await expect(banner(page)).toBeVisible();
  await page.getByRole('button', { name: 'Reject all', exact: true }).click();
  await expect(banner(page)).toBeHidden();
  await expect.poll(async () => (await consentCookie(page))?.data?.offered).toEqual(['necessary', 'analytics', 'marketing']);
  await expect.poll(async () => (await logFor(page, site)).map((r) => r.trigger)).toEqual(['first', 'reconsent']);

  await page.goto(`/demo/reconsent.html?site=${site}&pixel=1`);
  await page.waitForTimeout(700);
  await expect(banner(page)).toBeHidden();
});

test('a tracker added later on the same page (GTM) also asks again', async ({ page }) => {
  await page.goto('/demo/reconsent.html?site=rc-late');
  await page.getByRole('button', { name: 'Accept all', exact: true }).click();
  await expect(banner(page)).toBeHidden();
  await page.evaluate(() => {
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(s);
  });
  await expect(banner(page)).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { __pixelRan?: boolean }).__pixelRan)).toBeFalsy();
});

test('a choice saved by 0.4 (no list of seen categories) is not asked again after the upgrade', async ({ page }) => {
  await page.goto('/demo/reconsent.html?site=rc-migrate');
  const value = encodeURIComponent(
    JSON.stringify({
      categories: ['necessary', 'analytics'],
      revision: 0,
      data: null,
      consentTimestamp: new Date().toISOString(),
      consentId: '00000000-0000-4000-8000-000000000000',
      services: { necessary: [], analytics: [] },
      languageCode: 'en',
      lastConsentTimestamp: new Date().toISOString(),
      expirationTime: Date.now() + 86_400_000,
    }),
  );
  // Same domain cookie the engine writes (domain=localhost), so it is replaced, not duplicated.
  await page.context().addCookies([{ name: 'kockica_consent', value, domain: 'localhost', path: '/' }]);
  await page.goto('/demo/reconsent.html?site=rc-migrate&pixel=1');
  await page.waitForTimeout(700);
  await expect(banner(page)).toBeHidden();
  await expect.poll(async () => (await consentCookie(page))?.data?.offered).toEqual(['necessary', 'analytics', 'marketing']);
});

test('switched off: no new banner, the new category simply stays off', async ({ page }) => {
  await page.goto('/demo/reconsent.html?site=rc-off&off=1');
  await page.getByRole('button', { name: 'Accept all', exact: true }).click();
  await page.goto('/demo/reconsent.html?site=rc-off&off=1&pixel=1');
  await page.waitForTimeout(700);
  await expect(banner(page)).toBeHidden();
  expect(await page.evaluate(() => (window as unknown as { __pixelRan?: boolean }).__pixelRan)).toBeFalsy();
});
