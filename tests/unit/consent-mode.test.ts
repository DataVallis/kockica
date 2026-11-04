import { consentModeDefaultsSnippet, toConsentMode } from '../../src/consent-mode';

describe('toConsentMode', () => {
  it('denies every signal except security_storage when nothing is accepted', () => {
    expect(toConsentMode([])).toEqual({
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'denied',
      functionality_storage: 'denied',
      personalization_storage: 'denied',
      security_storage: 'granted',
    });
  });

  it('treats "necessary" alone exactly like nothing accepted', () => {
    expect(toConsentMode(['necessary'])).toEqual(toConsentMode([]));
  });

  it('grants only analytics_storage for analytics', () => {
    const s = toConsentMode(['necessary', 'analytics']);
    expect(s.analytics_storage).toBe('granted');
    expect(s.ad_storage).toBe('denied');
    expect(s.ad_user_data).toBe('denied');
    expect(s.ad_personalization).toBe('denied');
  });

  it('grants all three advertising signals for marketing (Consent Mode v2)', () => {
    const s = toConsentMode(['marketing']);
    expect([s.ad_storage, s.ad_user_data, s.ad_personalization]).toEqual(['granted', 'granted', 'granted']);
    expect(s.analytics_storage).toBe('denied');
  });

  it('grants functionality and personalization storage for functional', () => {
    const s = toConsentMode(['functional']);
    expect(s.functionality_storage).toBe('granted');
    expect(s.personalization_storage).toBe('granted');
    expect(s.ad_storage).toBe('denied');
  });

  it('ignores unknown category names', () => {
    expect(toConsentMode(['tracking', 'ads'])).toEqual(toConsentMode([]));
  });
});

describe('consentModeDefaultsSnippet', () => {
  it('sets a denied default before any tag and turns on ads data redaction', () => {
    const snippet = consentModeDefaultsSnippet();
    expect(snippet).toContain("gtag('consent','default',");
    expect(snippet).toContain('"ad_user_data":"denied"');
    expect(snippet).toContain('"analytics_storage":"denied"');
    expect(snippet).toContain("gtag('set','ads_data_redaction',true)");
    expect(snippet).not.toContain('"ad_storage":"granted"');
    expect(snippet).toContain('"security_storage":"granted"');
  });
});
