import { expect, test, type Page } from '@playwright/test';

/**
 * Compliance journeys (TASK-016 in the plan): nothing optional before consent,
 * equal Accept / Reject, reject = only the consent cookie, withdrawal as easy as consent, proof in the log.
 */

const OPTIONAL_COOKIES = ['_ga_demo', '_fbp'];

async function cookieNames(page: Page): Promise<string[]> {
  return (await page.context().cookies()).map((c) => c.name).sort();
}

async function consentModeCalls(page: Page): Promise<Array<[string, string, Record<string, string>]>> {
  return page.evaluate(() =>
    ((window as unknown as { dataLayer: IArguments[] }).dataLayer ?? [])
      .map((entry) => Array.from(entry) as [string, string, Record<string, string>])
      .filter((e) => e[0] === 'consent'),
  );
}

async function logRecords(page: Page, consentId: string): Promise<Array<Record<string, unknown>>> {
  const res = await page.request.get('/log');
  const all = (await res.json()) as Array<Record<string, unknown>>;
  return all.filter((r) => r.consentId === consentId);
}

async function consentId(page: Page): Promise<string> {
  const cookie = (await page.context().cookies()).find((c) => c.name === 'kockica_consent');
  expect(cookie, 'kockica_consent cookie').toBeDefined();
  return (JSON.parse(decodeURIComponent(cookie!.value)) as { consentId: string }).consentId;
}

const banner = (page: Page) => page.locator('#cc-main .cm');
const acceptBtn = (page: Page) => banner(page).getByRole('button', { name: 'Sprejmi vse', exact: true });
const rejectBtn = (page: Page) => banner(page).getByRole('button', { name: 'Zavrni vse', exact: true });

test.beforeEach(async ({ page }) => {
  // The banner hides itself from bots (hideFromBots), and automated Chrome reports navigator.webdriver = true.
  await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
  await page.goto('/demo/');
  await expect(banner(page)).toBeVisible();
});

test('first visit: banner names the controller, nothing optional runs, Consent Mode defaults to denied', async ({ page }) => {
  await expect(banner(page)).toContainText('Upravljavec: Data Vallis d.o.o., Maribor.');
  await expect(banner(page)).toContainText('merjenje obiska in oglaševanje');

  expect(await cookieNames(page)).toEqual([]);
  expect(await page.evaluate(() => (window as unknown as { __analyticsLoaded?: boolean }).__analyticsLoaded)).toBeUndefined();
  expect(await page.evaluate(() => (window as unknown as { __pixelLoaded?: boolean }).__pixelLoaded)).toBeUndefined();

  const iframe = page.locator('iframe[data-kockica-category="marketing"]');
  await expect(iframe).not.toHaveAttribute('src', /.+/);
  await expect(page.locator('.kockica-iframe-placeholder')).toContainText('Oglaševalski piškotki');

  const calls = await consentModeCalls(page);
  expect(calls[0]?.[1]).toBe('default');
  expect(calls[0]?.[2]).toMatchObject({ ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied' });
});

test('Accept and Reject sit on the first layer with equal size and style', async ({ page }) => {
  await expect(acceptBtn(page)).toBeVisible();
  await expect(rejectBtn(page)).toBeVisible();
  const [a, r] = await Promise.all([acceptBtn(page).boundingBox(), rejectBtn(page).boundingBox()]);
  expect(a && r).toBeTruthy();
  expect(Math.abs(a!.width - r!.width)).toBeLessThanOrEqual(1);
  expect(Math.abs(a!.height - r!.height)).toBeLessThanOrEqual(1);

  const style = (sel: ReturnType<typeof acceptBtn>) =>
    sel.evaluate((el) => {
      const s = getComputedStyle(el);
      return { bg: s.backgroundColor, color: s.color, weight: s.fontWeight, size: s.fontSize };
    });
  expect(await style(acceptBtn(page))).toEqual(await style(rejectBtn(page)));
});

test('Reject all: only the consent cookie, no optional script, denied update, logged as reject_all', async ({ page }) => {
  await rejectBtn(page).click();
  await expect(banner(page)).toBeHidden();

  await page.waitForTimeout(300);
  expect(await cookieNames(page)).toEqual(['kockica_consent']);
  for (const name of OPTIONAL_COOKIES) expect(await cookieNames(page)).not.toContain(name);
  expect(await page.evaluate(() => (window as unknown as { __analyticsLoaded?: boolean }).__analyticsLoaded)).toBeUndefined();

  const calls = await consentModeCalls(page);
  const update = calls.filter((c) => c[1] === 'update').at(-1);
  expect(update?.[2]).toMatchObject({ ad_storage: 'denied', analytics_storage: 'denied' });

  const id = await consentId(page);
  await expect.poll(async () => (await logRecords(page, id)).map((r) => r.action)).toEqual(['reject_all']);
  const [record] = await logRecords(page, id);
  expect(record).toMatchObject({ siteId: 'demo', accepted: ['necessary'], rejected: ['necessary', 'analytics', 'marketing'].slice(1), page: expect.stringMatching(/\/demo\/$/) });

  // The choice holds on reload: no banner, still nothing optional.
  await page.reload();
  await expect(page.locator('#kockica-revisit')).toBeVisible();
  await expect(banner(page)).toBeHidden();
  expect(await cookieNames(page)).toEqual(['kockica_consent']);
});

test('Accept all: scripts and iframe load, granted update, logged as accept_all', async ({ page }) => {
  await acceptBtn(page).click();
  await expect(banner(page)).toBeHidden();

  await expect.poll(() => cookieNames(page)).toEqual(['_fbp', '_ga_demo', 'kockica_consent']);
  expect(await page.evaluate(() => (window as unknown as { __analyticsLoaded?: boolean }).__analyticsLoaded)).toBe(true);
  await expect(page.locator('iframe[data-kockica-category="marketing"]')).toHaveAttribute('src', './embed.html');
  await expect(page.locator('.kockica-iframe-placeholder')).toHaveCount(0);

  const update = (await consentModeCalls(page)).filter((c) => c[1] === 'update').at(-1);
  expect(update?.[2]).toMatchObject({ ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted', analytics_storage: 'granted' });

  const id = await consentId(page);
  await expect.poll(async () => (await logRecords(page, id)).map((r) => r.action)).toEqual(['accept_all']);
});

test('withdrawal is as easy as consent: revisit button → Reject all clears optional cookies', async ({ page }) => {
  await acceptBtn(page).click();
  await expect.poll(() => cookieNames(page)).toContain('_ga_demo');

  const revisit = page.getByRole('button', { name: 'Nastavitve piškotkov', exact: true });
  await expect(revisit).toBeVisible();
  await revisit.click();

  const prefs = page.locator('#cc-main .pm');
  await expect(prefs).toBeVisible();
  await prefs.getByRole('button', { name: 'Zavrni vse', exact: true }).click();

  await expect.poll(() => cookieNames(page)).toEqual(['kockica_consent']);
  await expect(page.locator('iframe[data-kockica-category="marketing"]')).not.toHaveAttribute('src', /.+/);

  const id = await consentId(page);
  await expect.poll(async () => (await logRecords(page, id)).map((r) => r.action)).toEqual(['accept_all', 'reject_all']);
});

test('custom choice: only analytics, logged as custom', async ({ page }) => {
  await banner(page).getByRole('button', { name: 'Nastavitve', exact: true }).click();
  const prefs = page.locator('#cc-main .pm');
  await expect(prefs).toBeVisible();

  // No category is pre-ticked.
  const toggles = prefs.locator('input.section__toggle:not([disabled])');
  const count = await toggles.count();
  expect(count).toBeGreaterThan(0);
  for (let i = 0; i < count; i++) await expect(toggles.nth(i)).not.toBeChecked();

  await prefs.locator('input.section__toggle[value="analytics"]').check({ force: true });
  await prefs.getByRole('button', { name: 'Shrani izbiro', exact: true }).click();

  await expect.poll(() => cookieNames(page)).toEqual(['_ga_demo', 'kockica_consent']);
  const id = await consentId(page);
  await expect.poll(async () => (await logRecords(page, id)).map((r) => r.action)).toEqual(['custom']);
});

test('the iframe placeholder button gives consent for that category only', async ({ page }) => {
  // On small screens the banner covers the bottom of the page; scroll the placeholder to the top like a visitor would.
  await page.locator('.kockica-iframe-placeholder').evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 16));
  await page.locator('.kockica-iframe-placeholder').getByRole('button', { name: 'Dovoli in prikaži' }).click();
  await expect(page.locator('iframe[data-kockica-category="marketing"]')).toHaveAttribute('src', './embed.html');
  const id = await consentId(page);
  await expect.poll(async () => (await logRecords(page, id)).map((r) => [r.action, r.accepted])).toEqual([
    ['custom', ['necessary', 'marketing']],
  ]);
});

test('banner is a labelled landmark and its buttons are keyboard reachable', async ({ page }) => {
  // Non-blocking banner = role "region" (a modal dialog would trap the page); it carries the title as its name.
  await expect(page.getByRole('region', { name: 'Piškotki na tej strani' })).toBeVisible();
  let reached = false;
  for (let i = 0; i < 12 && !reached; i++) {
    await page.keyboard.press('Tab');
    reached = await page.evaluate(() => {
      const el = document.activeElement;
      return !!el && el.tagName === 'BUTTON' && !!el.closest('#cc-main');
    });
  }
  expect(reached).toBe(true);
});

test('a footer link with data-kockica-preferences opens the settings', async ({ page }) => {
  await rejectBtn(page).click();
  await expect(banner(page)).toBeHidden();
  await page.getByRole('link', { name: 'Nastavitve piškotkov', exact: true }).click();
  await expect(page.locator('#cc-main .pm')).toBeVisible();
});

test('the floating button is small and single-coloured', async ({ page }) => {
  await rejectBtn(page).click();
  const button = page.locator('#kockica-revisit');
  await expect(button).toBeVisible();
  const box = await button.boundingBox();
  expect(box!.width).toBeLessThanOrEqual(40);
  expect(box!.height).toBeLessThanOrEqual(40);
  const fills = await button.locator('svg path').evaluateAll((paths) => [...new Set(paths.map((p) => p.getAttribute('fill')))]);
  expect(fills).toEqual(['currentColor']);
});
