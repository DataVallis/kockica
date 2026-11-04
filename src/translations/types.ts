import type { OptionalCategory } from '../types';
import type { TrackerId } from '../trackers';

export interface CategoryTexts {
  title: string;
  description: string;
  /** Short purpose used in the first-layer sentence, e.g. "merjenje obiska". */
  purpose: string;
}

/**
 * All texts for one language. Placeholders are filled by `buildTranslation`:
 * {purposes}, {controller}, {policyLink}.
 * Every string is plain text except `moreDescription`, where {policyLink} becomes a link.
 */
export interface LanguageTexts {
  consentTitle: string;
  /** First layer. Must name the purposes, mention third parties and how to change the choice. */
  consentDescription: string;
  /** Used when the site has no optional categories at all. */
  consentDescriptionNecessaryOnly: string;
  controllerLine: string;
  acceptAll: string;
  rejectAll: string;
  preferences: string;
  save: string;
  close: string;
  /** Singular|plural, shown next to a category with services. */
  serviceCounter: string;
  preferencesTitle: string;
  introTitle: string;
  introDescription: string;
  necessaryTitle: string;
  necessaryDescription: string;
  categories: Record<OptionalCategory, CategoryTexts>;
  moreTitle: string;
  moreDescription: string;
  policyLinkText: string;
  /** Policy name as a stand-alone link label (footer), e.g. "Politika piškotkov". */
  policyTitle: string;
  /** Word joining the last two purposes ("in", "and", "und" …). */
  and: string;
  poweredBy: string;
  revisitLabel: string;
  /** Shown instead of a blocked iframe. {category} = the category title. */
  iframeNotice: string;
  iframeButton: string;
  /** Cookie table column headers. */
  tableName: string;
  tableProvider: string;
  tablePurpose: string;
  tableDuration: string;
  /** Duration label for cookies deleted when the browser closes. */
  session: string;
  consentCookiePurpose: string;
  otherCookiesTitle: string;
  otherCookiesNote: string;
  noCookies: string;
  /** What each known tracker is for, shown in the cookie tables. */
  trackerPurposes: Record<TrackerId, string>;
}
