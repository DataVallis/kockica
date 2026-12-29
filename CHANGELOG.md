# Changelog

## 0.6.0 — 2026-12-29
- **No banner when there is nothing to choose:** a site with only necessary cookies shows no banner and no corner
  button (the law does not require one); the cookie table and footer "Cookie settings" link still work. As soon as a
  tracker brings an optional category, the banner appears by itself. Option `hideWhenNecessaryOnly` (default `true`;
  `data-hide-when-necessary-only="false"` to show it anyway).
- **Phones:** Reject all on the left, Accept all on the right (same size and style). Desktop keeps Accept all first.
- CDN snippets in README and AI-INSTALL.md use `@0.6`.

## 0.5.2 — 2026-12-26
- Compact banner on phones: Accept all and Reject all side by side with the same size and style, Settings below,
  tighter spacing and slightly smaller text; buttons stay at least 44 px high. Takes 39% of a Pixel 7 screen (was
  50%) and 61% of an iPhone SE (was 84%). Desktop unchanged. Sites that shrank the banner with their own CSS can
  remove it.
- `package.json` names the repository, homepage and issue tracker (needed for npm provenance now that the GitHub
  repository is public).

## 0.5.1 — 2026-11-05
- Console warning when a page loads Google AdSense or Ad Manager: Kockica is not a Google-certified CMP / IAB TCF, so
  personalised ads in the EEA, UK and Switzerland need another CMP. README section "Not for personalised Google ads".
- README legal notice: technical tool, not legal advice, no compliance guarantee, templates to be reviewed.
- CDN snippets in README and AI-INSTALL.md use `@0.5`.

## 0.5.0 — 2026-11-05
- **Automatic re-consent:** when the page offers a category the visitor has not been shown (e.g. a tracker added later
  through GTM, on load or after start), the banner appears again; earlier choices stay, the new category starts off.
  No `revision` bump needed. Option `reconsentOnNewCategories` (default `true`). Choices saved by 0.4 are not asked
  again just because of the upgrade.
- **GTM offers every category:** with Google Tag Manager on the page the banner offers functional, analytics and
  advertising, so "Accept all" covers tags added to the container later. Option `gtmOffersAllCategories` (default `true`).
- Consent log records and `onChange` get a `trigger`: `first`, `change` or `reconsent`.
- ADR-025.

## 0.4.1 — 2026-11-05
- The "Powered by Kockica" credit links to https://datavallis.com/kockica (was the Data Vallis home page); URL now
  HTML-escaped in the link.

## 0.4.0 — 2026-11-04
- New languages: Swedish (`sv`), Finnish (`fi`), Norwegian Bokmål (`nb`) — 22 built in. Drafts for native-speaker /
  lawyer review.
- Pages marked `lang="no"` or `lang="nn"` get the Bokmål pack; `no` in `languages` / `translations` is read as `nb`.
- CDN snippets in README and AI-INSTALL.md now use `@0.4`.

## 0.3.2 — 2026-11-04
- `AI-INSTALL.md` in the package: step-by-step install procedure for AI coding agents (survey, remove the old banner,
  install, trackers, policy page, tests, report). README links it, so an npm link is enough to hand the job to an agent.
- First release published automatically on merge (ADR-024).

## 0.3.1 — 2026-11-04
- Fix for single-page apps (Next.js, React Router …): a cookie table (`data-kockica-cookie-table`) or a consent-gated
  iframe that appears after a client-side navigation is now filled / gated right away (was: only on full page loads).
- README: Next.js App Router setup with a cookie policy URL per language.

## 0.3.0 — 2026-11-04
- **19 built-in languages:** en, sl, de, hr, it, fr, es, pt, nl, da, pl, cs, sk, hu, bg, uk, ru, el, sq (new texts are
  drafts for native-speaker / lawyer review).
- A page loads only its own language: English is bundled, the others are separate files (CDN: `lang/<code>.json` next to
  `kockica.min.js`, ~1.5 KB each; npm: code-split chunks). The CDN script got smaller: 21.7 KB gzip (was 26.2 KB).
- The banner shows the page's language (`<html lang>`, or the browser language with `autoDetectLanguage: 'browser'`).
- **Breaking (npm API):** `BUILT_IN_TEXTS` removed; use `BUILT_IN_LANGUAGES`, `EN_TEXTS` and `loadLanguage(code)`.
  Tracker purposes moved from `TRACKERS[i].purpose` to the language packs (`trackerPurposes`).
- Development needs Node 22.18+ (`.nvmrc`).

## 0.2.0 — 2026-11-04
- **Automatic tracker detection and blocking** (`autoBlock`, default on): GA4, Google Ads, GTM, Meta Pixel, Hotjar,
  Clarity, LinkedIn Insight, TikTok Pixel, YouTube, Vimeo, Google Maps — in HTML and in tags added from JavaScript.
  No `services` list needed; the banner offers the categories it finds.
- `googleMode`: `'advanced'` (default) keeps Google tags loaded and cookieless via Consent Mode v2; `'basic'` blocks them.
- **Cookie tables**: shortcode `<div data-kockica-cookie-table></div>` and tables in the settings layer, localised.
- New services: `linkedinInsight`, `tiktokPixel`, `vimeo`. GA cookies listed precisely (`_ga`, `_ga_*`, `_gid`).
- Returning visitors: trackers of accepted categories start immediately on page load.
- README in English, examples with `Example Ltd.`.

## 0.1.1 — 2026-11-04
- Docs: README examples use placeholders (`my-site`, `Primer d.o.o.`, `example.com`) instead of real company names.
- Fix: `sdkVersion` in consent log records now comes from `package.json` at build time (was hard-coded).

## 0.1.0 — 2026-11-04
- First release of Kockica: opt-in banner over vanilla-cookieconsent, Google Consent Mode v2, service presets,
  consent-gated iframes, consent log client, CDN build, sl/en/de/it/hr texts, discreet revisit button.
