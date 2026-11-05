import { buildCookieConsentConfig, resolveConfig, withDetected } from '../../src/config';
import { buildCookieRows, formatDuration, renderCookieTables, renderTableHtml } from '../../src/cookie-table';
import { readStoredCategories } from '../../src/state';
import { loadLanguage } from '../../src/translations';

beforeAll(async () => {
  await loadLanguage('sl');
});

const input = {
  language: 'en',
  trackers: ['ga4', 'metaPixel'] as const,
  consentCookie: { name: 'kockica_consent', days: 182 },
  siteProvider: 'Example Ltd.',
  visibleCookies: [] as string[],
};

describe('cookie rows', () => {
  it('always lists the consent cookie as necessary', () => {
    const rows = buildCookieRows({ ...input, trackers: [] });
    expect(rows.necessary).toEqual([
      { name: 'kockica_consent', provider: 'Example Ltd.', purpose: 'Stores your cookie choice.', duration: '182 days' },
    ]);
  });

  it('lists the cookies of detected trackers under their category', () => {
    const rows = buildCookieRows(input);
    expect(rows.analytics?.map((r) => r.name)).toEqual(['_ga', '_ga_*', '_gid']);
    expect(rows.marketing?.map((r) => r.name)).toEqual(['_fbp', '_fbc']);
    expect(rows.analytics?.[0]).toMatchObject({ provider: 'Google', duration: '2 years' });
  });

  it('finds trackers from cookies already in the browser', () => {
    const rows = buildCookieRows({ ...input, trackers: [], visibleCookies: ['_clck', '_hjSessionUser_9'] });
    expect(rows.analytics?.map((r) => r.name)).toEqual(['_hjSessionUser_*', '_hjSession_*', '_clck', '_clsk']); // database order, not browser order
  });

  it('puts unknown first-party cookies under "other", never the consent cookie', () => {
    const rows = buildCookieRows({ ...input, trackers: [], visibleCookies: ['PHPSESSID', 'kockica_consent'] });
    expect(rows.other).toEqual([{ name: 'PHPSESSID', provider: 'Example Ltd.', purpose: '—', duration: '—' }]);
  });

  it('labels third-party cookies with the service', () => {
    const rows = buildCookieRows({ ...input, trackers: ['youtube'] });
    expect(rows.marketing?.find((r) => r.name === 'YSC')).toMatchObject({ provider: 'Google (YouTube)', duration: 'Session' });
  });

  it('localises purposes, headers and durations', () => {
    const rows = buildCookieRows({ ...input, language: 'sl' });
    expect(rows.analytics?.[0]?.purpose).toBe('Razlikuje obiskovalce in obiske za statistiko uporabe strani.');
    expect(rows.analytics?.[0]?.duration).toBe('2 leti');
    expect(renderTableHtml(rows, 'sl')).toContain('<th scope="col">Piškotek</th>');
  });

  it('falls back to English purposes for languages without a pack', () => {
    const rows = buildCookieRows({ ...input, language: 'ja' });
    expect(rows.analytics?.[0]?.purpose).toMatch(/^Distinguishes visitors/);
  });
});

describe('formatDuration', () => {
  it.each([
    [null, 'en', 'Session'],
    [{ value: 1, unit: 'day' as const }, 'en', '1 day'],
    [{ value: 30, unit: 'minute' as const }, 'en', '30 minutes'],
    [{ value: 13, unit: 'month' as const }, 'en', '13 months'],
    [{ value: 2, unit: 'year' as const }, 'de', '2 Jahre'],
  ])('%j in %s → %s', (d, lang, expected) => {
    expect(formatDuration(d, lang, 'Session')).toBe(expected);
  });
});

describe('cookie table shortcode', () => {
  it('fills every [data-kockica-cookie-table] element with one table per category', () => {
    document.body.innerHTML = '<main><div data-kockica-cookie-table></div><div data-kockica-cookie-table></div></main>';
    const count = renderCookieTables(buildCookieRows(input), 'en');
    expect(count).toBe(2);
    const first = document.querySelector('[data-kockica-cookie-table]')!;
    expect(first.querySelectorAll('section').length).toBe(3);
    expect(first.querySelector('[data-category="marketing"] tbody')?.textContent).toContain('_fbp');
  });

  it('says so when nothing but the consent cookie is used', () => {
    document.body.innerHTML = '<div data-kockica-cookie-table></div>';
    renderCookieTables(buildCookieRows({ ...input, trackers: [] }), 'en');
    expect(document.body.textContent).toContain('No cookies that need consent were detected on this page.');
  });

  it('escapes cookie names it does not know', () => {
    const html = renderTableHtml(buildCookieRows({ ...input, trackers: [], visibleCookies: ['<b>x</b>'] }), 'en');
    expect(html).not.toContain('<b>x</b>');
    expect(html).toContain('&lt;b&gt;x&lt;/b&gt;');
  });
});

describe('detected trackers in the banner', () => {
  const base = resolveConfig({ siteId: 's', controller: { name: 'Example Ltd.' }, policyUrl: '/cookie-policy' });
  const noop = { onFirstConsent: () => {}, onConsent: () => {}, onChange: () => {} };

  it('offers only categories of detected trackers', () => {
    expect(withDetected(base, ['metaPixel']).categories).toEqual(['marketing']);
    expect(withDetected(base, ['ga4', 'youtube', 'vimeo']).categories).toEqual(['functional', 'analytics', 'marketing']);
  });

  it('Google Tag Manager brings every category (gtmOffersAllCategories, ADR-025)', () => {
    expect(withDetected(base, ['gtm']).categories).toEqual(['functional', 'analytics', 'marketing']);
  });

  it('keeps categories the site listed itself', () => {
    const r = resolveConfig({ siteId: 's', controller: { name: 'X' }, policyUrl: '/p', categories: ['functional'] });
    expect(withDetected(r, ['metaPixel']).categories).toEqual(['functional', 'marketing']);
  });

  it('adds cookie tables to the settings layer', () => {
    const effective = withDetected(base, ['ga4']);
    const cc = buildCookieConsentConfig(effective, noop, (language) => buildCookieRows({ ...input, language, trackers: effective.services }));
    const en = cc.language.translations.en as { preferencesModal: { sections: Array<{ linkedCategory?: string; cookieTable?: { body: Array<{ name: string }> } }> } };
    const analytics = en.preferencesModal.sections.find((s) => s.linkedCategory === 'analytics');
    const necessary = en.preferencesModal.sections.find((s) => s.linkedCategory === 'necessary');
    expect(analytics?.cookieTable?.body.map((r) => r.name)).toEqual(['_ga', '_ga_*', '_gid']);
    expect(necessary?.cookieTable?.body.map((r) => r.name)).toEqual(['kockica_consent']);
  });
});

describe('readStoredCategories', () => {
  const cookie = (v: object) => `other=1; kockica_consent=${encodeURIComponent(JSON.stringify(v))}`;

  it('reads categories for the current revision', () => {
    expect(readStoredCategories('kockica_consent', 0, cookie({ categories: ['necessary', 'marketing'], revision: 0 }))).toEqual([
      'necessary',
      'marketing',
    ]);
  });

  it('ignores another revision, a missing cookie and garbage', () => {
    expect(readStoredCategories('kockica_consent', 1, cookie({ categories: ['necessary'], revision: 0 }))).toBeNull();
    expect(readStoredCategories('kockica_consent', 0, 'other=1')).toBeNull();
    expect(readStoredCategories('kockica_consent', 0, 'kockica_consent=%7Bnope')).toBeNull();
  });
});
