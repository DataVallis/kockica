import { BUILT_IN_TEXTS, buildTranslation, joinPurposes } from '../../src/translations';
import type { LanguageTexts } from '../../src/translations';

function flatten(obj: object, prefix = ''): Record<string, unknown> {
  return Object.entries(obj).reduce<Record<string, unknown>>((acc, [k, v]) => {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object') Object.assign(acc, flatten(v, key));
    else acc[key] = v;
    return acc;
  }, {});
}

const reference = flatten(BUILT_IN_TEXTS.sl);

describe.each(Object.entries(BUILT_IN_TEXTS))('language pack %s', (lang, texts) => {
  const flat = flatten(texts);

  it('has exactly the same keys as sl', () => {
    expect(Object.keys(flat).sort()).toEqual(Object.keys(reference).sort());
  });

  it('has no empty strings', () => {
    for (const [key, value] of Object.entries(flat)) {
      expect(typeof value, `${lang}.${key}`).toBe('string');
      expect((value as string).trim().length, `${lang}.${key}`).toBeGreaterThan(0);
    }
  });

  it('keeps the placeholders the builder fills in', () => {
    expect(texts.consentDescription).toContain('{purposes}');
    expect(texts.controllerLine).toContain('{controller}');
    expect(texts.moreDescription).toContain('{policyLink}');
    expect(texts.iframeNotice).toContain('{category}');
  });

  it('has a reject button that differs from the accept button', () => {
    expect(texts.rejectAll).not.toBe(texts.acceptAll);
  });
});

describe('buildTranslation', () => {
  const ctx = { controllerName: 'Beachrex d.o.o.', policyUrl: 'https://beachrex.com/cookies', categories: ['analytics', 'marketing'] as const, branding: true };
  const t = buildTranslation(BUILT_IN_TEXTS.sl, { ...ctx, categories: [...ctx.categories] });

  it('names the controller and the purposes on the first layer (ZEKom-2, 225/1)', () => {
    expect(t.consentModal.description).toContain('Upravljavec: Beachrex d.o.o.');
    expect(t.consentModal.description).toContain('merjenje obiska in oglaševanje');
  });

  it('puts Reject all on the first layer', () => {
    expect(t.consentModal.acceptNecessaryBtn).toBe('Zavrni vse');
    expect(t.consentModal.acceptAllBtn).toBe('Sprejmi vse');
  });

  it('links the policy and credits Data Vallis with rel=nofollow', () => {
    expect(t.consentModal.footer).toContain('href="https://beachrex.com/cookies">Politika piškotkov</a>');
    expect(t.consentModal.footer).toContain('rel="nofollow noopener"');
    expect(t.consentModal.footer).toContain('Data Vallis');
  });

  it('drops the credit when branding is off', () => {
    const plain = buildTranslation(BUILT_IN_TEXTS.sl, { ...ctx, categories: [...ctx.categories], branding: false });
    expect(plain.consentModal.footer).not.toContain('Data Vallis');
  });

  it('has one preferences section per offered category plus intro, necessary and more info', () => {
    expect(t.preferencesModal.sections.map((s) => s.linkedCategory ?? null)).toEqual([null, 'necessary', 'analytics', 'marketing', null]);
  });

  it('escapes HTML in the controller name and refuses javascript: policy URLs', () => {
    const evil = buildTranslation(BUILT_IN_TEXTS.en, {
      controllerName: '<img src=x onerror=alert(1)>',
      policyUrl: 'javascript:alert(1)',
      categories: ['analytics'],
      branding: false,
    });
    expect(evil.consentModal.description).not.toContain('<img');
    expect(evil.consentModal.description).toContain('&lt;img');
    expect(evil.consentModal.footer).toContain('href="#"');
    expect(evil.consentModal.footer).not.toContain('javascript:');
  });

  it('uses the necessary-only text when no optional category is offered', () => {
    const none = buildTranslation(BUILT_IN_TEXTS.en, { ...ctx, categories: [] });
    expect(none.consentModal.description).toContain('only use necessary cookies');
  });
});

describe('joinPurposes', () => {
  it.each([
    [[], ''],
    [['a'], 'a'],
    [['a', 'b'], 'a in b'],
    [['a', 'b', 'c'], 'a, b in c'],
  ])('%j → %s', (items, expected) => {
    expect(joinPurposes(items as string[], 'in')).toBe(expected);
  });
});

// Keeps the type import used for type-checking the packs.
export type _Checked = LanguageTexts;
