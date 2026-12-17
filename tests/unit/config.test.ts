import { buildCookieConsentConfig, deepMerge, DVConsentConfigError, isFramed, pickLanguage, quietInFrame, resolveConfig } from '../../src/config';
import { loadLanguage } from '../../src/translations';
import type { DVConsentConfig } from '../../src/types';

beforeAll(async () => {
  await loadLanguage('sl');
});

const base: DVConsentConfig = {
  siteId: 'my-site',
  controller: { name: 'Primer d.o.o.' },
  policyUrl: 'https://example.com/cookies',
};
const noop = { onFirstConsent: () => {}, onConsent: () => {}, onChange: () => {} };

describe('resolveConfig — required fields fail loud', () => {
  it.each([
    ['siteId', { ...base, siteId: '' }],
    ['siteId', { ...base, siteId: '   ' }],
    ['controller.name', { ...base, controller: { name: '' } }],
    ['policyUrl', { ...base, policyUrl: '' }],
  ])('throws when %s is missing', (field, config) => {
    expect(() => resolveConfig(config as DVConsentConfig)).toThrow(DVConsentConfigError);
    expect(() => resolveConfig(config as DVConsentConfig)).toThrow(`"${field}" is required.`);
  });

  it('throws on an unknown service', () => {
    expect(() => resolveConfig({ ...base, services: ['ga4', 'tiktok' as never] })).toThrow('Unknown service "tiktok"');
  });

  it('throws on an unknown category', () => {
    expect(() => resolveConfig({ ...base, categories: ['ads' as never] })).toThrow('Unknown category "ads"');
  });

  it('throws on an empty language list', () => {
    expect(() => resolveConfig({ ...base, languages: [' '] })).toThrow('"languages"');
  });

  it.each([-1, 1.5])('throws on revision %s', (revision) => {
    expect(() => resolveConfig({ ...base, revision })).toThrow('"revision"');
  });

  it.each([
    [0, false],
    [1, true],
    [395, true],
    [396, false],
  ])('expiresAfterDays %i valid=%s', (days, valid) => {
    const run = () => resolveConfig({ ...base, expiresAfterDays: days });
    if (valid) expect(run().expiresAfterDays).toBe(days);
    else expect(run).toThrow('"expiresAfterDays"');
  });

  it('accepts only https log endpoints (http allowed for localhost)', () => {
    expect(() => resolveConfig({ ...base, logEndpoint: 'http://example.com/log' })).toThrow('https://');
    expect(resolveConfig({ ...base, logEndpoint: 'https://log.datavallis.com/v1' }).logEndpoint).toBe(
      'https://log.datavallis.com/v1',
    );
    expect(resolveConfig({ ...base, logEndpoint: 'http://localhost:4321/log' }).logEndpoint).toBe(
      'http://localhost:4321/log',
    );
  });
});

describe('resolveConfig — defaults', () => {
  it('defaults to sl + en, 182 days, revision 0, Consent Mode on, branding on, box layout', () => {
    const r = resolveConfig(base);
    expect(r.languages).toEqual(['sl', 'en']);
    expect(r.expiresAfterDays).toBe(182);
    expect(r.revision).toBe(0);
    expect(r.consentMode).toBe(true);
    expect(r.branding).toBe(true);
    expect(r.layout).toBe('box');
    expect(r.position).toBe('bottom left');
    expect(r.revisitPosition).toBe('left');
    expect(r.logEndpoint).toBeNull();
    expect(r.categories).toEqual([]);
  });

  it('derives categories from services, in fixed order, without duplicates', () => {
    const r = resolveConfig({ ...base, services: ['youtube', 'ga4', 'googleMaps', 'metaPixel', 'ga4'] });
    expect(r.categories).toEqual(['functional', 'analytics', 'marketing']);
    expect(r.services).toEqual(['youtube', 'ga4', 'googleMaps', 'metaPixel']);
  });

  it('normalises and de-duplicates languages', () => {
    expect(resolveConfig({ ...base, languages: ['SL', 'en', 'sl', ' de '] }).languages).toEqual(['sl', 'en', 'de']);
  });
});

describe('pickLanguage', () => {
  const langs = ['en', 'de', 'hr'];
  it.each([
    ['document', 'de-AT', 'x', 'de'],
    ['document', 'fr', 'de', 'en'],
    ['document', '', 'de', 'en'],
    ['browser', 'en', 'HR-hr', 'hr'],
  ] as const)('%s, html lang %j, browser %j → %s', (detect, documentLang, browserLang, expected) => {
    expect(pickLanguage(langs, detect, { documentLang, browserLang })).toBe(expected);
  });
});

describe('Norwegian codes', () => {
  it.each([
    ['no', 'nb'],
    ['nn-NO', 'nb'],
    ['nb-NO', 'nb'],
  ])('<html lang="%s"> shows the Bokmål pack', (documentLang, expected) => {
    expect(pickLanguage(['en', 'nb'], 'document', { documentLang, browserLang: '' })).toBe(expected);
  });

  it('accepts "no" in the site\'s language list as Bokmål', () => {
    expect(resolveConfig({ ...base, languages: ['en', 'no', 'nb'] }).languages).toEqual(['en', 'nb']);
  });
});

describe('buildCookieConsentConfig — compliance defaults', () => {
  const cc = buildCookieConsentConfig(resolveConfig({ ...base, services: ['ga4', 'metaPixel', 'googleMaps'] }), noop);

  it('is opt-in and blocks script tags', () => {
    expect(cc.mode).toBe('opt-in');
    expect(cc.manageScriptTags).toBe(true);
    expect(cc.autoClearCookies).toBe(true);
  });

  it('gives Accept and Reject equal weight in both layers', () => {
    expect(cc.guiOptions?.consentModal?.equalWeightButtons).toBe(true);
    expect(cc.guiOptions?.preferencesModal?.equalWeightButtons).toBe(true);
  });

  it('has no pre-ticked optional categories; necessary is read-only', () => {
    expect(cc.categories.necessary).toEqual({ enabled: true, readOnly: true });
    for (const name of ['functional', 'analytics', 'marketing']) {
      expect(cc.categories[name]?.enabled).toBe(false);
      expect(cc.categories[name]?.readOnly).toBe(false);
    }
  });

  it('clears the preset cookies of a category on reject', () => {
    expect(cc.categories.analytics?.autoClear?.cookies.map((c) => String(c.name))).toEqual(['_ga', '/^_ga_/', '_gid']);
    expect(cc.categories.marketing?.services?.metaPixel?.label).toBe('Meta Pixel');
  });

  it('stores the choice in the kockica_consent cookie', () => {
    expect(cc.cookie?.name).toBe('kockica_consent');
    expect(cc.cookie?.expiresAfterDays).toBe(182);
    expect(cc.cookie?.domain).toBeUndefined();
  });

  it('uses the first language as default and builds every language', () => {
    expect(cc.language.default).toBe('sl');
    expect(Object.keys(cc.language.translations)).toEqual(['sl', 'en']);
  });

  it('builds only the page language when told to (one pack per page view)', () => {
    const one = buildCookieConsentConfig(resolveConfig({ ...base, languages: ['sl', 'en'] }), noop, undefined, 'sl');
    expect(one.language.default).toBe('sl');
    expect(one.language.autoDetect).toBeUndefined();
    expect(Object.keys(one.language.translations)).toEqual(['sl']);
  });

  it('shares consent across subdomains when cookieDomain is set', () => {
    const withDomain = buildCookieConsentConfig(resolveConfig({ ...base, cookieDomain: '.example.com' }), noop);
    expect(withDomain.cookie?.domain).toBe('.example.com');
  });

  it('falls back to English texts for a language without a built-in pack and merges overrides', () => {
    const cfg = buildCookieConsentConfig(
      resolveConfig({
        ...base,
        languages: ['ja'],
        translations: { ja: { consentModal: { title: 'Cookies sur ce site', acceptAllBtn: 'Tout accepter' } } },
      }),
      noop,
    );
    const fr = cfg.language.translations.ja as { consentModal: { title: string; acceptAllBtn: string; acceptNecessaryBtn: string } };
    expect(fr.consentModal.title).toBe('Cookies sur ce site');
    expect(fr.consentModal.acceptAllBtn).toBe('Tout accepter');
    expect(fr.consentModal.acceptNecessaryBtn).toBe('Reject all');
  });
});

describe('deepMerge', () => {
  it('merges nested objects and replaces arrays', () => {
    expect(deepMerge({ a: { b: 1, c: 2 }, d: [1, 2] }, { a: { c: 3 }, d: [9] })).toEqual({ a: { b: 1, c: 3 }, d: [9] });
  });
  it('returns the base for an undefined override', () => {
    expect(deepMerge({ a: 1 }, undefined)).toEqual({ a: 1 });
  });
});

describe('framed pages (editor preview)', () => {
  it('isFramed: top window is not framed, a child or a cross-origin parent is', () => {
    const top = {} as Window;
    expect(isFramed(Object.assign(top, { self: top, top }))).toBe(false);
    expect(isFramed({ self: {}, top: {} } as unknown as Window)).toBe(true);
    const crossOrigin = {
      self: {},
      get top(): Window {
        throw new Error('SecurityError');
      },
    } as unknown as Window;
    expect(isFramed(crossOrigin)).toBe(true);
  });

  it('a framed page shows no banner, no floating button and no re-consent prompt', () => {
    const quiet = quietInFrame(resolveConfig(base), true);
    expect(quiet.autoShow).toBe(false);
    expect(quiet.revisitButton).toBe(false);
    expect(quiet.reconsentOnNewCategories).toBe(false);
    expect(buildCookieConsentConfig(quiet, noop).autoShow).toBe(false);
    // Deny-by-default stays: optional categories are still off.
    expect(buildCookieConsentConfig(quietInFrame(resolveConfig({ ...base, services: ['ga4'] }), true), noop).categories.analytics?.enabled).toBe(false);
  });

  it('a top-level page, or showInFrames: true, keeps the banner', () => {
    expect(buildCookieConsentConfig(quietInFrame(resolveConfig(base), false), noop).autoShow).toBe(true);
    const shown = quietInFrame(resolveConfig({ ...base, showInFrames: true }), true);
    expect(shown.autoShow).toBe(true);
    expect(shown.revisitButton).toBe(true);
  });
});
