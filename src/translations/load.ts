import type { BuiltInLanguage } from './languages';
import type { LanguageTexts } from './types';

/**
 * npm build: each pack is a dynamic import, so bundlers split it into its own chunk and an app downloads only the
 * language it shows. The CDN build swaps this module for `load-cdn.ts` (tsup.config.ts).
 */
const PACKS: Record<Exclude<BuiltInLanguage, 'en'>, () => Promise<{ default: unknown }>> = {
  sl: () => import('./sl.json'),
  de: () => import('./de.json'),
  hr: () => import('./hr.json'),
  it: () => import('./it.json'),
  fr: () => import('./fr.json'),
  es: () => import('./es.json'),
  pt: () => import('./pt.json'),
  nl: () => import('./nl.json'),
  da: () => import('./da.json'),
  pl: () => import('./pl.json'),
  cs: () => import('./cs.json'),
  sk: () => import('./sk.json'),
  hu: () => import('./hu.json'),
  bg: () => import('./bg.json'),
  uk: () => import('./uk.json'),
  ru: () => import('./ru.json'),
  el: () => import('./el.json'),
  sq: () => import('./sq.json'),
  sv: () => import('./sv.json'),
  fi: () => import('./fi.json'),
  nb: () => import('./nb.json'),
};

export function importPack(code: Exclude<BuiltInLanguage, 'en'>): Promise<LanguageTexts> {
  return PACKS[code]().then((m) => m.default as LanguageTexts);
}

/** Only meaningful in the CDN build, where packs are fetched from next to the script. */
export function setPackBase(scriptSrc: string): void {
  void scriptSrc;
}
