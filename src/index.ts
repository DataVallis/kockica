import * as CookieConsent from 'vanilla-cookieconsent';
import { warnIfAdsWithoutTcf } from './ads-warning';
import { startAutoBlocking } from './autoblock';
import {
  buildCookieConsentConfig,
  COOKIE_NAME,
  isFramed,
  offeredCategories,
  pickLanguage,
  quietInFrame,
  resolveConfig,
  withDetected,
} from './config';
import { buildCookieRows, renderCookieTables, TABLE_ATTRIBUTE, visibleCookieNames, type CookieRows } from './cookie-table';
import { setConsentModeDefaults, updateConsentMode } from './consent-mode';
import { applyIframes } from './iframes';
import { buildLogRecord, sendLogRecord } from './log';
import { bindPreferenceLinks, mountRevisitButton, unmountRevisitButton } from './revisit';
import { SERVICE_PRESETS } from './services';
import { mergeSeen, readSeen, SEEN_KEY, unseenCategories } from './reconsent';
import { readStoredCategories, toState } from './state';
import { loadLanguage, textsFor } from './translations';
import type { CategoryName, ConsentState, ConsentTrigger, DVConsentApi, DVConsentConfig, ServiceKey } from './types';

export type {
  CategoryName,
  ConsentAction,
  ConsentState,
  ConsentTrigger,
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
export { TRACKERS } from './trackers';
export type { Tracker, TrackerId } from './trackers';
export { BUILT_IN_LANGUAGES, EN_TEXTS, loadLanguage } from './translations';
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
  // In an iframe (e.g. a site editor's preview) the banner stays hidden unless showInFrames is on.
  const resolved = quietInFrame(resolveConfig(config), isFramed());
  if (resolved.consentMode) setConsentModeDefaults();

  // What the visitor allowed so far (read straight from the cookie, before the engine starts).
  let accepted: string[] = readStoredCategories(COOKIE_NAME, resolved.revision) ?? ['necessary'];
  let effective = resolved;
  let offered = offeredCategories(effective);
  let current: ConsentState | null = null;
  let ready = false;
  let pageWatcher: MutationObserver | null = null;

  // One language per page view: the one the page is in. Its pack loads now, in parallel with the page;
  // blocking below does not wait for it.
  const language = pickLanguage(resolved.languages, resolved.autoDetectLanguage, {
    documentLang: document.documentElement.lang,
    browserLang: typeof navigator === 'undefined' ? '' : navigator.language,
  });
  const textsReady = loadLanguage(language);
  const currentLanguage = (): string => language;

  const rowsFor = (language: string): CookieRows =>
    buildCookieRows({
      language,
      trackers: effective.services,
      consentCookie: { name: COOKIE_NAME, days: resolved.expiresAfterDays },
      siteProvider: resolved.controllerName,
      visibleCookies: visibleCookieNames(),
    });

  const renderTables = (): void => {
    const lang = currentLanguage();
    renderCookieTables(rowsFor(lang), lang);
  };

  // Auto-blocking starts now, synchronously, so it is in place before the parser reaches the site's tags.
  const blocker = resolved.autoBlock
    ? startAutoBlocking({
        isAllowed: (category) => accepted.includes(category),
        shouldBlock: (tracker) => !tracker.neverBlock && !(tracker.google && resolved.googleMode === 'advanced'),
        onDetect: (tracker) => {
          if (!ready) return;
          if (!effective.services.includes(tracker.id)) effective = { ...effective, services: [...effective.services, tracker.id] };
          renderTables();
          if (tracker.id === 'googleAds') warnIfAdsWithoutTcf();
          // A tracker added after start (GTM, a widget, a client-side route) may bring a category the banner does
          // not offer yet: rebuild the banner with it and, if the visitor already chose, ask about it (ADR-025).
          const next = withDetected(resolved, blocker?.detected() ?? []);
          if (next.categories.some((c) => !effective.categories.includes(c))) scheduleRebuild();
        },
        onIframeBlocked: () => renderIframes(accepted, currentLanguage()),
      })
    : null;

  const refresh = (cookie: CookieConsent.CookieValue): ConsentState => {
    current = toState(offered, cookie);
    accepted = [...current.accepted];
    blocker?.release(accepted);
    if (resolved.consentMode) updateConsentMode(current.accepted);
    renderIframes(current.accepted, currentLanguage());
    renderTables();
    if (resolved.revisitButton) {
      const button = mountRevisitButton(textsFor(currentLanguage()).revisitLabel, () => CookieConsent.showPreferences());
      button.classList.toggle('kockica-revisit--right', resolved.revisitPosition === 'right');
    }
    return current;
  };

  const record = (state: ConsentState, trigger: ConsentTrigger): void => {
    if (resolved.logEndpoint) sendLogRecord(resolved.logEndpoint, buildLogRecord(resolved.siteId, state, window.location, trigger));
    config.onChange?.(state, trigger);
  };

  // --- Automatic re-consent (ADR-025) ---
  // The cookie's data.offered lists every category the visitor has been shown.
  let asking = false; // the banner is open because of new categories
  let askedAnswered = false; // the visitor's answer to that was already logged (onChange)

  const saveSeen = (): void => {
    const seen = readSeen(CookieConsent.getCookie('data'));
    CookieConsent.setCookieData({ value: { [SEEN_KEY]: mergeSeen(seen, offered) }, mode: 'update' });
  };
  // The engine may write its cookie after its callbacks return; saving on the next task keeps our data in it.
  const saveSeenSoon = (): void => {
    setTimeout(() => {
      if (CookieConsent.validConsent()) saveSeen();
    }, 0);
  };

  /** After the engine (re)starts: migrate a pre-0.5 cookie, or ask about categories the visitor has not seen. */
  const checkSeen = (): void => {
    if (!CookieConsent.validConsent()) return;
    const seen = readSeen(CookieConsent.getCookie('data'));
    if (!seen) {
      saveSeen(); // cookie from 0.4 or older: treat what is offered now as seen, no banner
      return;
    }
    if (resolved.reconsentOnNewCategories && unseenCategories(offered, seen).length > 0) {
      asking = true;
      askedAnswered = false;
      CookieConsent.show(true); // previous choices stay ticked, new categories start off
    }
  };

  /** The visitor closed the banner / settings after being asked again: remember it even if nothing changed. */
  const onModalHide = (): void => {
    if (!asking) return;
    setTimeout(() => {
      const root = document.documentElement.classList;
      if (root.contains('show--consent') || root.contains('show--preferences')) return; // moved to the other layer
      if (!CookieConsent.validConsent()) return;
      asking = false;
      saveSeen();
      if (!askedAnswered && current) record(current, 'reconsent');
    }, 0);
  };

  let rebuildTimer: ReturnType<typeof setTimeout> | null = null;
  const scheduleRebuild = (): void => {
    if (rebuildTimer) return;
    rebuildTimer = setTimeout(() => {
      rebuildTimer = null;
      CookieConsent.reset(false); // keeps the cookie
      start();
    }, 50);
  };

  // Footer links etc.: <a href="#" data-kockica-preferences>Cookie settings</a>
  bindPreferenceLinks(() => CookieConsent.showPreferences());

  // The banner, script unblocking, iframes and tables wait for the DOM: loaded from <head>, the page's tags and
  // iframes are not parsed yet, and the trackers found by then decide which categories the banner offers.
  onDomReady(() => void textsReady.then(start));

  function start(): void {
    warnIfAdsWithoutTcf();
    effective = withDetected(resolved, blocker?.detected() ?? []);
    offered = offeredCategories(effective);
    const ccConfig = buildCookieConsentConfig(
      effective,
      {
        onConsent: ({ cookie }) => {
          refresh(cookie);
        },
        onFirstConsent: ({ cookie }) => {
          const state = refresh(cookie);
          saveSeenSoon();
          record(state, 'first');
        },
        onChange: ({ cookie }) => {
          const state = refresh(cookie);
          saveSeenSoon();
          record(state, asking ? 'reconsent' : 'change');
          if (asking) askedAnswered = true;
        },
        onModalHide,
      },
      rowsFor,
      language,
    );
    void CookieConsent.run(ccConfig).then(() => {
      ready = true;
      pageWatcher?.disconnect();
      pageWatcher = watchPage(() => {
        renderTables();
        renderIframes(accepted, currentLanguage());
      });
      checkSeen();
      if (!CookieConsent.validConsent()) {
        // Before any choice: keep gated iframes empty and show their placeholders.
        renderIframes(['necessary'], currentLanguage());
        renderTables();
      }
    });
  }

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
      blocker?.stop();
      pageWatcher?.disconnect();
      if (rebuildTimer) clearTimeout(rebuildTimer);
      unmountRevisitButton();
      current = null;
      api = null;
    },
  };
  return api;
}

const WATCHED = `[${TABLE_ATTRIBUTE}], iframe[data-kockica-category]`;

/**
 * Single-page apps (Next.js, React Router …) swap page content without a reload. Cookie tables and consent-gated
 * iframes that appear later are filled / gated as soon as they are added. Batched per microtask.
 */
function watchPage(update: () => void): MutationObserver {
  let queued = false;
  const observer = new MutationObserver((records) => {
    if (queued) return;
    const relevant = records.some((r) =>
      Array.from(r.addedNodes).some((n) => n instanceof Element && (n.matches(WATCHED) || n.querySelector(WATCHED) !== null)),
    );
    if (!relevant) return;
    queued = true;
    queueMicrotask(() => {
      queued = false;
      update();
    });
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
  return observer;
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
