/**
 * Languages shipped with the package. English is bundled; every other pack is a separate file loaded only when a
 * page needs it (npm: a code-split chunk, CDN: `lang/<code>.json` next to kockica.min.js). ADR-023.
 */
export const BUILT_IN_LANGUAGES = [
  'en', 'sl', 'de', 'hr', 'it', 'fr', 'es', 'pt', 'nl', 'da', 'pl', 'cs', 'sk', 'hu', 'bg', 'uk', 'ru', 'el', 'sq', 'sv', 'fi', 'nb',
] as const;

export type BuiltInLanguage = (typeof BUILT_IN_LANGUAGES)[number];

/** Other codes sites use for a built-in language: Norwegian `no` and Nynorsk `nn` get the Bokmål pack. */
const ALIASES: Record<string, BuiltInLanguage> = { no: 'nb', nn: 'nb' };

/** A site's own language code, lower-cased, with aliases applied (`no` / `nn-NO` → `nb`); other codes unchanged. */
export function aliasLanguage(code: string): string {
  const lower = code.trim().toLowerCase();
  const alias = ALIASES[lower.split('-')[0] ?? ''];
  return alias ?? lower;
}

/** Lower-case 2-letter code, with aliases applied (`nb-NO` → `nb`, `no` → `nb`). */
export function normalizeLanguage(code: string): string {
  const short = code.trim().slice(0, 2).toLowerCase();
  return ALIASES[short] ?? short;
}

export function isBuiltInLanguage(code: string): code is BuiltInLanguage {
  return (BUILT_IN_LANGUAGES as readonly string[]).includes(code);
}
