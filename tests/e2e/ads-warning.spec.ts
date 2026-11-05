import { expect, test } from '@playwright/test';

/** Kockica is not a Google-certified TCF CMP: a page with AdSense gets one clear console warning, the banner still works. */

const page = (ads: boolean) => `<!doctype html><html lang="en"><head>
<script src="/dist/kockica.min.js" data-site-id="ads" data-controller="Example Ltd." data-policy-url="/p" data-languages="en"></script>
${ads ? '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-0"></script>' : ''}
<script async src="https://www.googletagmanager.com/gtag/js?id=G-TEST"></script>
</head><body><h1>Ads test</h1></body></html>`;

for (const ads of [true, false]) {
  test(`AdSense warning ${ads ? 'shown once' : 'absent'}`, async ({ page: p }) => {
    await p.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
    await p.route(/googlesyndication|googletagmanager/, (r) => r.fulfill({ contentType: 'text/javascript', body: '' }));
    await p.route('**/demo/ads-test.html', (r) => r.fulfill({ contentType: 'text/html', body: page(ads) }));
    const warnings: string[] = [];
    p.on('console', (m) => {
      if (m.type() === 'warning' && m.text().includes('AdSense')) warnings.push(m.text());
    });
    await p.goto('/demo/ads-test.html');
    await expect(p.locator('#cc-main .cm')).toBeVisible();
    await p.waitForTimeout(300);
    expect(warnings.length).toBe(ads ? 1 : 0);
  });
}
