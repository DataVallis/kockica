import { devices, expect, test, type Browser } from '@playwright/test';

/**
 * On phones the first layer must not take over the screen: Accept all / Reject all side by side (same size, same
 * style), Settings below, tighter spacing. Tap targets stay at least 44 px high (Apple HIG; WCAG 2.5.8 needs 24 px).
 */

const PHONES = [
  // Before this change: 50%. Measured 39% locally and 41.5% on the CI runner (wider system font), hence 44%.
  { name: 'Pixel 7', device: devices['Pixel 7'], maxShare: 0.44 },
  // Before: 84%. Measured 61% locally.
  { name: 'iPhone SE (320 px)', device: devices['iPhone SE'], maxShare: 0.66 },
] as const;

async function open(browser: Browser, device: (typeof devices)[string], lang: string) {
  const context = await browser.newContext({ ...device });
  await context.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
  const page = await context.newPage();
  await page.route(/googletagmanager|facebook|youtube/, (r) => r.fulfill({ body: '' }));
  await page.goto(`/demo/languages.html?lang=${lang}`);
  const banner = page.locator('#cc-main .cm');
  await banner.waitFor();
  await expect.poll(async () => (await banner.boundingBox())?.y).toBeGreaterThan(0);
  await page.waitForTimeout(600); // slide-in finished
  return { context, page, banner };
}

test.describe('compact banner on phones', () => {
  test.skip(({ browserName }) => browserName !== 'chromium');

  for (const phone of PHONES) {
    test(`${phone.name}: banner takes at most ${phone.maxShare * 100}% of the screen`, async ({ browser }) => {
      const { context, page, banner } = await open(browser, phone.device, 'en');
      const box = (await banner.boundingBox())!;
      expect(box.height / page.viewportSize()!.height).toBeLessThanOrEqual(phone.maxShare);
      await context.close();
    });
  }

  for (const lang of ['en', 'de', 'hu', 'el']) {
    test(`Pixel 7, ${lang}: Accept and Reject side by side, equal, easy to tap`, async ({ browser }) => {
      const { context, page } = await open(browser, devices['Pixel 7'], lang);
      const accept = (await page.locator('#cc-main .cm__btn[data-role="all"]').boundingBox())!;
      const reject = (await page.locator('#cc-main .cm__btn[data-role="necessary"]').boundingBox())!;
      const settings = (await page.locator('#cc-main .cm__btn[data-role="show"]').boundingBox())!;
      expect(Math.abs(accept.y - reject.y)).toBeLessThan(1); // same row
      expect(reject.x).toBeLessThan(accept.x); // phones: Reject left, Accept right (owner's choice)
      expect(Math.abs(accept.width - reject.width)).toBeLessThan(1); // same size
      expect(Math.abs(accept.height - reject.height)).toBeLessThan(1);
      for (const b of [accept, reject, settings]) expect(b.height).toBeGreaterThanOrEqual(44);
      expect(settings.y).toBeGreaterThan(accept.y + accept.height - 1); // below
      const hScroll = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(hScroll).toBeLessThanOrEqual(0);
      await context.close();
    });
  }

  test('desktop layout is unchanged (buttons in a column next to the text)', async ({ browser }) => {
    const { context, page } = await open(browser, { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } }, 'en');
    const accept = (await page.locator('#cc-main .cm__btn[data-role="all"]').boundingBox())!;
    const reject = (await page.locator('#cc-main .cm__btn[data-role="necessary"]').boundingBox())!;
    expect(reject.y).toBeGreaterThan(accept.y + accept.height - 1); // desktop keeps Accept first
    await context.close();
  });
});
