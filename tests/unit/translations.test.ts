import { BUILT_IN_LANGUAGES, buildTranslation, EN_TEXTS, joinPurposes, loadLanguage, textsFor } from '../../src/translations';
import { TRACKERS } from '../../src/trackers';
import { PACKS } from './packs';

function flatten(obj: object, prefix = ''): Record<string, unknown> {
  return Object.entries(obj).reduce<Record<string, unknown>>((acc, [k, v]) => {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object') Object.assign(acc, flatten(v, key));
    else acc[key] = v;
    return acc;
  }, {});
}

const reference = flatten(EN_TEXTS);

it('ships a pack file for every built-in language and nothing else', () => {
  expect(Object.keys(PACKS).sort()).toEqual([...BUILT_IN_LANGUAGES].sort());
});

describe.each(Object.entries(PACKS))('language pack %s', (lang, texts) => {
  const flat = flatten(texts);

  it('has exactly the same keys as en', () => {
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

  it('describes every known tracker', () => {
    expect(Object.keys(texts.trackerPurposes).sort()).toEqual(TRACKERS.map((t) => t.id).sort());
  });

  it('is translated, not a copy of English (except the code-like words)', () => {
    if (lang === 'en') return;
    // Words the language really uses as-is ("Cookie", "Session"); Italian sites say "cookie policy".
    const allowed = new Set(['tableName', 'session', 'serviceCounter', ...(lang === 'it' ? ['policyLinkText', 'policyTitle'] : [])]);
    const same = Object.entries(flat).filter(([k, v]) => v === reference[k] && !allowed.has(k));
    expect(same.map(([k]) => k)).toEqual([]);
  });
});

describe('loadLanguage', () => {
  it('loads a pack once and makes it available to textsFor', async () => {
    expect(textsFor('pl')).toBe(EN_TEXTS);
    const pl = await loadLanguage('pl');
    expect(pl.acceptAll).toBe('Zaakceptuj wszystkie');
    expect(textsFor('pl')).toBe(pl);
    expect(await loadLanguage('pl')).toBe(pl);
  });

  it('gives English for a language without a pack', async () => {
    expect(await loadLanguage('ja')).toBe(EN_TEXTS);
  });
});

describe('buildTranslation', () => {
  const ctx = { controllerName: 'Primer d.o.o.', policyUrl: 'https://example.com/cookies', categories: ['analytics', 'marketing'] as const, branding: true };
  const t = buildTranslation(PACKS.sl!, { ...ctx, categories: [...ctx.categories] });

  it('names the controller and the purposes on the first layer (ZEKom-2, 225/1)', () => {
    expect(t.consentModal.description).toContain('Upravljavec: Primer d.o.o.');
    expect(t.consentModal.description).toContain('merjenje obiska in oglaševanje');
  });

  it('puts Reject all on the first layer', () => {
    expect(t.consentModal.acceptNecessaryBtn).toBe('Zavrni vse');
    expect(t.consentModal.acceptAllBtn).toBe('Sprejmi vse');
  });

  it('links the policy and credits Data Vallis with rel=nofollow', () => {
    expect(t.consentModal.footer).toContain('href="https://example.com/cookies">Politika piškotkov</a>');
    expect(t.consentModal.footer).toContain('rel="nofollow noopener"');
    expect(t.consentModal.footer).toContain('Data Vallis');
    expect(t.consentModal.footer).toContain('href="https://datavallis.com/kockica?utm_source=kockica&amp;utm_medium=banner"');
  });

  it('drops the credit when branding is off', () => {
    const plain = buildTranslation(PACKS.sl!, { ...ctx, categories: [...ctx.categories], branding: false });
    expect(plain.consentModal.footer).not.toContain('Data Vallis');
  });

  it('has one preferences section per offered category plus intro, necessary and more info', () => {
    expect(t.preferencesModal.sections.map((s) => s.linkedCategory ?? null)).toEqual([null, 'necessary', 'analytics', 'marketing', null]);
  });

  it('escapes HTML in the controller name and refuses javascript: policy URLs', () => {
    const evil = buildTranslation(EN_TEXTS, {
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
    const none = buildTranslation(EN_TEXTS, { ...ctx, categories: [] });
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

