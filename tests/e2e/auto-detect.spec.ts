import { expect, test, type Page } from '@playwright/test';

/**
 * Auto-detection (TASK-009): the page has unmodified GA4, Meta Pixel and YouTube tags and Kockica is told nothing.
 * Third-party hosts are answered by stand-ins so we can count exactly what was requested and when.
 */

interface Hits {
  ga: number;
  pixel: number;
  youtube: number;
}

const FAKE_GA = `
window.__gaLoaded = (window.__gaLoaded || 0) + 1;
(function check() {
  var dl = window.dataLayer || [], granted = false;
  for (var i = 0; i < dl.length; i++) { var e = dl[i]; if (e && e[0] === 'consent') granted = !!(e[2] && e[2].analytics_storage === 'granted'); }
  if (granted) document.cookie = '_ga=GA1.1.42; path=/; max-age=63072000; SameSite=Lax';
  else setTimeout(check, 50);
})();`;

const FAKE_PIXEL = `window.__pixelLoaded = true; document.cookie = '_fbp=fb.1.42; path=/; max-age=7776000; SameSite=Lax';`;

async function setup(page: Page, path: string): Promise<Hits> {
  const hits: Hits = { ga: 0, pixel: 0, youtube: 0 };
  await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
  await page.route('https://www.googletagmanager.com/**', (route) => {
    hits.ga++;
    return route.fulfill({ contentType: 'text/javascript', body: FAKE_GA });
  });
  await page.route('https://connect.facebook.net/**', (route) => {
    hits.pixel++;
    return route.fulfill({ contentType: 'text/javascript', body: FAKE_PIXEL });
  });
  await page.route('https://www.youtube-nocookie.com/**', (route) => {
    hits.youtube++;
    return route.fulfill({ contentType: 'text/html', body: '<p>video</p>' });
  });
  await page.goto(path);
  await expect(page.locator('#cc-main .cm')).toBeVisible();
  return hits;
}

const names = async (page: Page) => (await page.context().cookies()).map((c) => c.name).sort();

/** A frame that actually shows YouTube content (an aborted, replaced iframe leaves none). */
const youtubeFrames = (page: Page) => page.frames().filter((f) => f.url().includes('youtube'));

/**
 * Browser limit (documented in README "Automatic blocking"): an <iframe src> pasted into the HTML starts its request
 * when the parser inserts it, before any script can act. Kockica aborts it at once, so the content never loads or
 * renders and no cookie is set, but that first request may already have left. Same for the preload scanner and
 * <script src> in googleMode 'basic'. Tagged markup (data-src / type="text/plain") avoids the request entirely.
 */
const AT_MOST_ONE_EARLY_REQUEST = 1;
const banner = (page: Page) => page.locator('#cc-main .cm');

test('detects GA4, Meta Pixel and YouTube by itself and offers analytics + marketing', async ({ page }) => {
  const hits = await setup(page, '/demo/auto.html');
  await expect(banner(page)).toContainText('measuring visits and advertising');
  await page.locator('#cc-main .cm').getByRole('button', { name: 'Settings', exact: true }).click();
  const prefs = page.locator('#cc-main .pm');
  await expect(prefs.getByText('Analytics cookies', { exact: true })).toBeVisible();
  await expect(prefs.getByText('Advertising cookies', { exact: true })).toBeVisible();
  await expect(prefs.getByText('Functional cookies', { exact: true })).toHaveCount(0);
  expect(hits.pixel).toBe(0);
});

test('before consent: Meta Pixel and YouTube never requested; GA loads cookieless (advanced Consent Mode)', async ({ page }) => {
  const hits = await setup(page, '/demo/auto.html');
  await page.waitForTimeout(500);
  expect(hits.pixel).toBe(0);
  expect(youtubeFrames(page)).toHaveLength(0);
  expect(hits.youtube).toBeLessThanOrEqual(AT_MOST_ONE_EARLY_REQUEST);
  expect(hits.ga).toBe(1);
  expect(await names(page)).toEqual([]);
  expect(await page.evaluate(() => (window as unknown as { __pixelLoaded?: boolean }).__pixelLoaded)).toBeUndefined();
  await expect(page.locator('iframe[title="Demo video"]')).not.toHaveAttribute('src', /.+/);
  await expect(page.locator('.kockica-iframe-placeholder')).toContainText('Advertising cookies');
});

test('Accept all: Pixel and video load, GA sets its cookie', async ({ page }) => {
  const hits = await setup(page, '/demo/auto.html');
  await banner(page).getByRole('button', { name: 'Accept all', exact: true }).click();
  await expect.poll(() => names(page)).toEqual(['_fbp', '_ga', 'kockica_consent']);
  expect(hits.pixel).toBe(1);
  await expect(page.locator('iframe[title="Demo video"]')).toHaveAttribute('src', 'https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ');
  await expect.poll(() => youtubeFrames(page).length).toBe(1);
  await expect.poll(() => youtubeFrames(page)[0]?.content() ?? '').toContain('video');
});

test('Reject all: only the consent cookie, Pixel never requested', async ({ page }) => {
  const hits = await setup(page, '/demo/auto.html');
  await banner(page).getByRole('button', { name: 'Reject all', exact: true }).click();
  await page.waitForTimeout(500);
  expect(await names(page)).toEqual(['kockica_consent']);
  expect(hits.pixel).toBe(0);
  expect(youtubeFrames(page)).toHaveLength(0);
  expect(hits.youtube).toBeLessThanOrEqual(AT_MOST_ONE_EARLY_REQUEST);
});

test('returning visitor who accepted marketing gets the Pixel straight away on the next page', async ({ page }) => {
  const hits = await setup(page, '/demo/auto.html');
  await banner(page).getByRole('button', { name: 'Accept all', exact: true }).click();
  await expect.poll(() => hits.pixel).toBe(1);
  await page.reload();
  await expect.poll(() => hits.pixel).toBe(2);
  await expect(banner(page)).toBeHidden();
});

test('cookie table shortcode lists the detected cookies by category', async ({ page }) => {
  await setup(page, '/demo/auto.html');
  const table = page.locator('[data-kockica-cookie-table]');
  await expect(table.locator('[data-category="necessary"]')).toContainText('kockica_consent');
  await expect(table.locator('[data-category="analytics"]')).toContainText('_ga');
  await expect(table.locator('[data-category="analytics"]')).toContainText('2 years');
  await expect(table.locator('[data-category="marketing"]')).toContainText('_fbp');
  await expect(table.locator('[data-category="marketing"]')).toContainText('Google (YouTube)');
  await expect(table.getByRole('columnheader', { name: 'Purpose' }).first()).toBeVisible();
});

test('the settings layer shows the same cookie tables', async ({ page }) => {
  await setup(page, '/demo/auto.html');
  await page.locator('#cc-main .cm').getByRole('button', { name: 'Settings', exact: true }).click();
  const prefs = page.locator('#cc-main .pm');
  await prefs.getByRole('button', { name: /Analytics cookies/ }).click();
  await expect(prefs.locator('table').filter({ hasText: '_ga_*' })).toBeVisible();
});

test('googleMode basic: GA does not run until consent either', async ({ page }) => {
  const hits = await setup(page, '/demo/auto-basic.html');
  const gaRuns = () => page.evaluate(() => (window as unknown as { __gaLoaded?: number }).__gaLoaded ?? 0);
  await page.waitForTimeout(500);
  expect(await gaRuns()).toBe(0);
  expect(await names(page)).toEqual([]);
  expect(hits.ga).toBeLessThanOrEqual(AT_MOST_ONE_EARLY_REQUEST); // preload scanner, see AT_MOST_ONE_EARLY_REQUEST
  await banner(page).getByRole('button', { name: 'Accept all', exact: true }).click();
  await expect.poll(gaRuns).toBe(1);
  await expect.poll(() => names(page)).toContain('_ga');
});

test('the generated cookie table never makes the page wider than the screen (banner stays on screen)', async ({ page }) => {
  await setup(page, '/demo/auto.html');
  // Narrowest common phone width: a table without its own scroll box always overflows here, whatever the font.
  await page.setViewportSize({ width: 320, height: 640 });
  await expect(page.locator('[data-kockica-cookie-table] table').first()).toBeVisible();
  const measure = () =>
    page.evaluate(() => ({
      // clientWidth = layout width; on phones innerWidth grows with overflowing content, so it cannot be used.
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      zoomedOut: window.innerWidth - 320,
      bannerBelowFold: document.querySelector('#cc-main .cm')!.getBoundingClientRect().bottom - window.innerHeight,
    }));
  // The banner slides in; wait until it has settled before judging its position.
  await expect.poll(async () => (await measure()).bannerBelowFold).toBeLessThanOrEqual(0);
  const m = await measure();
  expect(m.overflow).toBeLessThanOrEqual(0);
  expect(m.zoomedOut).toBeLessThanOrEqual(0);
});
