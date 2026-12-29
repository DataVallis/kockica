import { expect, test } from '@playwright/test';

/** A site with only necessary cookies shows no banner and no corner button; a tracker added later brings the banner. */

const html = (attrs = '') => `<!doctype html><html lang="en"><head>
<script src="/dist/kockica.min.js" data-site-id="nec" data-controller="Example Ltd." data-policy-url="/p" data-languages="en" ${attrs}></script>
</head><body><h1>Only necessary</h1><a href="#" data-kockica-preferences>Cookie settings</a><div id="t" data-kockica-cookie-table></div></body></html>`;

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
  await page.route(/facebook/, (r) => r.fulfill({ contentType: 'text/javascript', body: '' }));
});

test('no banner, no corner button, the cookie table still lists the consent cookie', async ({ page }) => {
  await page.route('**/demo/nec.html', (r) => r.fulfill({ contentType: 'text/html', body: html() }));
  await page.goto('/demo/nec.html');
  await expect(page.locator('#t table').first()).toBeVisible();
  await expect(page.locator('#t')).toContainText('kockica_consent');
  await page.waitForTimeout(700);
  await expect(page.locator('#cc-main .cm')).toHaveCount(0);
  await expect(page.locator('#kockica-revisit')).toHaveCount(0);
  // The footer link still opens the settings.
  await page.getByRole('link', { name: 'Cookie settings' }).click();
  await expect(page.locator('#cc-main .pm')).toBeVisible();
});

test('a tracker added later shows the banner', async ({ page }) => {
  await page.route('**/demo/nec.html', (r) => r.fulfill({ contentType: 'text/html', body: html() }));
  await page.goto('/demo/nec.html');
  await expect(page.locator('#t table').first()).toBeVisible();
  await page.evaluate(() => {
    const s = document.createElement('script');
    s.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(s);
  });
  await expect(page.locator('#cc-main .cm')).toBeVisible();
});

test('data-hide-when-necessary-only="false" shows the banner anyway', async ({ page }) => {
  await page.route('**/demo/nec.html', (r) => r.fulfill({ contentType: 'text/html', body: html('data-hide-when-necessary-only="false"') }));
  await page.goto('/demo/nec.html');
  await expect(page.locator('#cc-main .cm')).toBeVisible();
});
