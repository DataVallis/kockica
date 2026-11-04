import * as CookieConsent from 'vanilla-cookieconsent';
import { buildCookieConsentConfig, offeredCategories, resolveConfig } from './config';
import { setConsentModeDefaults, updateConsentMode } from './consent-mode';
import { applyIframes } from './iframes';
import { buildLogRecord, sendLogRecord } from './log';
import { bindPreferenceLinks, mountRevisitButton, unmountRevisitButton } from './revisit';
import { SERVICE_PRESETS } from './services';
import { toState } from './state';
import { textsFor } from './translations';
import type { CategoryName, ConsentState, DVConsentApi, DVConsentConfig, ServiceKey } from './types';

export type {
  CategoryName,
  ConsentAction,
  ConsentState,
  DVConsentApi,
  DVConsentConfig,
  OptionalCategory,
  ServiceKey,
  BuiltInLanguage,
} from './types';
export type { ConsentLogRecord } from './log';
export type { LanguageTexts } from './translations';
export { consentModeDefaultsSnippet, toConsentMode } from './consent-mode';
export { SERVICE_PRESETS } from './services';
export { BUILT_IN_TEXTS } from './translations';
export { DVConsentConfigError } from './config';
export { PACKAGE_VERSION } from './log';

let api: DVConsentApi | null = null;

/**
 * Start the consent banner. Call once, as early as possible (before analytics and ad tags).
 * Throws DVConsentConfigError on invalid config.
 */
export function initConsent(config: DVConsentConfig): DVConsentApi {
  if (api) {
    console.warn('[@datavallis/consent] initConsent() was already called; returning the existing instance.');
    return api;
  }
  const resolved = resolveConfig(config);
  const offered = offeredCategories(resolved);
  if (resolved.consentMode) setConsentModeDefaults();

  let current: ConsentState | null = null;

  const currentLanguage = (): string => {
    const code = CookieConsent.getCookie('languageCode') || document.documentElement.lang || resolved.languages[0] || 'en';
    return code.slice(0, 2).toLowerCase();
  };

  const refresh = (cookie: CookieConsent.CookieValue): ConsentState => {
    current = toState(offered, cookie);
    if (resolved.consentMode) updateConsentMode(current.accepted);
    renderIframes(current.accepted, currentLanguage());
    if (resolved.revisitButton) {
      const button = mountRevisitButton(textsFor(currentLanguage()).revisitLabel, () => CookieConsent.showPreferences());
      button.classList.toggle('kockica-revisit--right', resolved.revisitPosition === 'right');
    }
    return current;
  };

  const record = (state: ConsentState): void => {
    if (resolved.logEndpoint) sendLogRecord(resolved.logEndpoint, buildLogRecord(resolved.siteId, state, window.location));
    config.onChange?.(state);
  };

  const ccConfig = buildCookieConsentConfig(resolved, {
    onConsent: ({ cookie }) => {
      refresh(cookie);
    },
    onFirstConsent: ({ cookie }) => {
      record(refresh(cookie));
    },
    onChange: ({ cookie }) => {
      record(refresh(cookie));
    },
  });

  // Consent Mode defaults are set synchronously above. The banner, script unblocking and iframes wait for the
  // DOM: when loaded from <head>, the blocked <script type="text/plain"> tags and iframes are not parsed yet.
  // Footer links etc.: <a href="#" data-kockica-preferences>Nastavitve piškotkov</a>
  bindPreferenceLinks(() => CookieConsent.showPreferences());

  onDomReady(() => {
    void CookieConsent.run(ccConfig).then(() => {
      // Before any choice: keep gated iframes empty and show their placeholders.
      if (!CookieConsent.validConsent()) renderIframes(['necessary'], currentLanguage());
    });
  });

  api = {
    acceptedCategory: (name: CategoryName) => name === 'necessary' || CookieConsent.acceptedCategory(name),
    acceptedService: (service: ServiceKey) => {
      const preset = SERVICE_PRESETS[service];
      return Boolean(preset) && CookieConsent.acceptedService(service, preset.category);
    },
    showPreferences: () => CookieConsent.showPreferences(),
    show: () => CookieConsent.show(true),
    getState: () => current,
    reset: () => {
      CookieConsent.reset(true);
      unmountRevisitButton();
      current = null;
      api = null;
    },
  };
  return api;
}

function onDomReady(fn: () => void): void {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn, { once: true });
  else fn();
}

function renderIframes(accepted: readonly string[], language: string): void {
  if (typeof document === 'undefined') return;
  const texts = textsFor(language);
  applyIframes(
    accepted,
    {
      notice: (title) => texts.iframeNotice.replace('{category}', title),
      button: texts.iframeButton,
      categoryTitle: (category) =>
        category in texts.categories ? texts.categories[category as keyof typeof texts.categories].title : category,
    },
    (category) => {
      const keep = CookieConsent.getUserPreferences().acceptedCategories;
      CookieConsent.acceptCategory([...new Set([...keep, category])]);
    },
  );
}
