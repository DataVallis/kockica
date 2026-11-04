import { matchCookie, matchIframe, matchScript, TRACKERS } from '../../src/trackers';
import { BUILT_IN_TEXTS } from '../../src/translations';

describe('tracker database', () => {
  it.each([
    ['https://www.googletagmanager.com/gtag/js?id=G-ABC123', 'ga4'],
    ['https://www.googletagmanager.com/gtag/js?l=dataLayer&id=G-ABC123', 'ga4'],
    ['https://www.googletagmanager.com/gtag/js?id=AW-123456', 'googleAds'],
    ['https://www.googletagmanager.com/gtm.js?id=GTM-XYZ', 'gtm'],
    ['https://www.google-analytics.com/analytics.js', 'ga4'],
    ['https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js', 'googleAds'],
    ['https://connect.facebook.net/en_US/fbevents.js', 'metaPixel'],
    ['https://static.hotjar.com/c/hotjar-123.js?sv=6', 'hotjar'],
    ['https://www.clarity.ms/tag/abc', 'clarity'],
    ['https://snap.licdn.com/li.lms-analytics/insight.min.js', 'linkedinInsight'],
    ['https://analytics.tiktok.com/i18n/pixel/events.js', 'tiktokPixel'],
    ['https://www.youtube.com/iframe_api', 'youtube'],
    ['https://maps.googleapis.com/maps/api/js?key=x', 'googleMaps'],
  ])('script %s → %s', (url, id) => {
    expect(matchScript(url)?.id).toBe(id);
  });

  it.each([
    'https://example.com/app.js',
    'https://cdn.jsdelivr.net/npm/@datavallis/consent@0.1/dist/kockica.min.js',
    'https://www.google.com/recaptcha/api.js',
    '',
  ])('does not match %s', (url) => {
    expect(matchScript(url)).toBeNull();
  });

  it.each([
    ['https://www.youtube-nocookie.com/embed/abc', 'youtube'],
    ['https://www.youtube.com/embed/abc?start=4', 'youtube'],
    ['https://player.vimeo.com/video/123', 'vimeo'],
    ['https://www.google.com/maps/embed?pb=!1m18', 'googleMaps'],
    ['https://www.googletagmanager.com/ns.html?id=GTM-XYZ', 'gtm'],
  ])('iframe %s → %s', (url, id) => {
    expect(matchIframe(url)?.id).toBe(id);
  });

  it.each([
    ['_ga', 'ga4'],
    ['_ga_ABC123', 'ga4'],
    ['_gid', 'ga4'],
    ['_gcl_au', 'googleAds'],
    ['_fbp', 'metaPixel'],
    ['_hjSessionUser_123', 'hotjar'],
    ['_clck', 'clarity'],
    ['_ttp', 'tiktokPixel'],
  ])('cookie %s → %s', (name, id) => {
    expect(matchCookie(name)?.tracker.id).toBe(id);
  });

  it('does not claim unknown cookies', () => {
    expect(matchCookie('PHPSESSID')).toBeNull();
    expect(matchCookie('kockica_consent')).toBeNull();
    expect(matchCookie('_gat_x')).toBeNull();
  });

  it('every tracker has a purpose in every built-in language and a unique id', () => {
    const ids = TRACKERS.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const t of TRACKERS) {
      for (const lang of Object.keys(BUILT_IN_TEXTS)) {
        expect(t.purpose[lang as keyof typeof t.purpose]?.trim().length, `${t.id}.${lang}`).toBeGreaterThan(0);
      }
    }
  });

  it('marks only Google tags as google and only GTM as never blocked', () => {
    expect(TRACKERS.filter((t) => t.google).map((t) => t.id)).toEqual(['ga4', 'gtm', 'googleAds']);
    expect(TRACKERS.filter((t) => t.neverBlock).map((t) => t.id)).toEqual(['gtm']);
  });
});
