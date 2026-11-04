# TASK-001 feedback
Status: PARTIAL — code, tests and docs done locally; stays PARTIAL until the owner creates the GitHub repo and CI has run there (DEVELOPMENT-RULES §4).

## What I implemented
- `@datavallis/consent` 0.1.0: `initConsent()` over vanilla-cookieconsent 3.3.0 (pinned).
- Opt-in, no pre-ticked categories, Accept / Reject equal weight on both layers, controller + purposes on the first layer.
- Language packs sl, en, de, it, hr (draft texts), overrides + extra languages via `translations`.
- Google Consent Mode v2: synchronous denied default, update on every choice, SSR snippet `consentModeDefaultsSnippet()`.
- Service presets: ga4, gtm, googleAds, metaPixel, hotjar, clarity, youtube, googleMaps (cookies erased on reject; Meta/Clarity consent APIs called).
- Consent-gated iframes with placeholder; revisit button (placeholder cubes icon); consent log client (`sendBeacon`, text/plain JSON).
- CDN build `dist/kockica.min.js` (IIFE, config via `data-*`, loads `style.css` itself); DV theme with dark mode.
- Demo (`demo/`) with fake analytics and pixel scripts and a local log endpoint (`scripts/serve.mjs`).
- Docs: HANDOFF, MANIFEST, PRODUCT-SPEC, ARCHITECTURE, DECISIONS (ADR-001…013), CHEATSHEET, technical/, tasks/; CI workflow; LICENSE + NOTICE.

## Files changed (path — why)
- `src/index.ts` — public API, wiring of callbacks, log, iframes, revisit button.
- `src/config.ts` — validation, defaults, pure vanilla config builder.
- `src/consent-mode.ts`, `src/services.ts`, `src/state.ts`, `src/log.ts`, `src/iframes.ts`, `src/revisit.ts`, `src/html.ts`, `src/types.ts`.
- `src/translations/*` — texts and builder.
- `src/cdn.ts`, `src/theme.css`, `scripts/build-css.mjs`, `scripts/serve.mjs`.
- `tests/unit/*` (6 files), `tests/e2e/consent.spec.ts`.
- `demo/*`, `docs/*`, `README.md`, `CLAUDE.md`, `.github/workflows/ci.yml`, configs.

## Deviations from the task (and why)
- **Engine starts on `DOMContentLoaded`** instead of immediately (ADR-009). Found by E2E: from `<head>` the blocked scripts were not parsed yet, so Accept did not run them.
- **Banner role is `region`, not `dialog`** (ADR-007) — vanilla's non-blocking banner; the E2E a11y test asserts a labelled region.
- **CDN bundle is ~19 KB gzip**, not the < 15 KB from the earlier plan (vanilla alone is most of it). CI guard set at 25 KB.
- **Single package, not a monorepo** (ADR-012). React wrapper moved to TASK-006.
- **E2E ran on the installed Google Chrome** (`PW_CHANNEL=chrome`): Playwright's Chromium download is blocked in this sandbox. CI installs Playwright Chromium normally.
- **E2E overrides `navigator.webdriver`**: vanilla's `hideFromBots` hides the banner from automated browsers. Production keeps `hideFromBots: true`.

## New dependencies (package@version — why)
- `vanilla-cookieconsent@3.3.0` — the consent engine (MIT). Runtime.
- Dev: `typescript@6.0.3`, `tsup@9.0.0`, `vitest@5.1.0`, `jsdom@30.1.3`, `@playwright/test@1.64.1`, `eslint@10.14.0`, `@eslint/js@10.0.1`, `typescript-eslint@8.72.1`, `@types/node@22.20.5` — build, tests, lint, types for config files.
Owner approval needed per DEVELOPMENT-RULES §10.

## How to verify (command — expected result)
- `npm ci && npm run check` — lint, typecheck, 84 unit tests, build all pass.
- `npx playwright install chromium && npm run test:e2e` — 16 passed (8 desktop + 8 mobile).
- `npm run demo` → http://localhost:4321/demo/ — banner in Slovenian; "Zavrni vse" leaves only `kockica_consent`; "Sprejmi vse" sets `_ga_demo` and `_fbp`; http://localhost:4321/log lists the records.

## Test results (real outputs, this session, 2026-11-04 09:50 Europe/Ljubljana, after the footer-label fix)
`npm run check` → `CHECK_EXIT=0`:
```
 Test Files  6 passed (6)
      Tests  84 passed (84)
   Start at  09:50:47
dist/style.css written (36,248 bytes)
CHECK_EXIT=0
```
`PW_CHANNEL=chrome npx playwright test` → `E2E_EXIT=0`:
```
  ✓   1 [desktop] › first visit: banner names the controller, nothing optional runs, Consent Mode defaults to denied (702ms)
  ✓   2 [desktop] › Accept and Reject sit on the first layer with equal size and style (649ms)
  ✓   3 [desktop] › Reject all: only the consent cookie, no optional script, denied update, logged as reject_all (1.7s)
  ✓   4 [desktop] › Accept all: scripts and iframe load, granted update, logged as accept_all (1.3s)
  ✓   5 [desktop] › withdrawal is as easy as consent: revisit button → Reject all clears optional cookies (1.6s)
  ✓   6 [desktop] › custom choice: only analytics, logged as custom (1.3s)
  ✓   7 [desktop] › the iframe placeholder button gives consent for that category only (720ms)
  ✓   8 [desktop] › banner is a labelled landmark and its buttons are keyboard reachable (618ms)
  ✓ 9–16 [mobile] › same 8 tests (Pixel 7)
  16 passed (20.8s)
```
CDN bundle: `gzip: 19626` bytes. Bundle starts with the MIT banner naming Data Vallis and Orest Bida.

## Deliberate breaks (what was broken → failing output → restored → passing output)
| Break | Broken | Restored |
| --- | --- | --- |
| `equalWeightButtons: false` (consent layer) | unit: `× gives Accept and Reject equal weight in both layers` — 1 failed / 26 passed | 27 passed |
| optional categories `enabled: true` (pre-ticked) | unit: `× has no pre-ticked optional categories; necessary is read-only` — 1 failed | 27 passed |
| `escapeHtml` returns input unchanged | unit: `× escapes HTML in the controller name and refuses javascript: policy URLs` — 1 failed / 30 passed | 31 passed |
| Consent Mode default not set | e2e desktop: `✘ first visit … Consent Mode defaults to denied` — 1 failed | 1 passed |
| `equalWeightButtons: false` | e2e desktop: `✘ Accept and Reject sit on the first layer with equal size and style` — 1 failed | 1 passed |
| `mode: 'opt-out'` + categories `enabled: true` (scripts before consent) | e2e desktop: `✘ first visit…`, `✘ Reject all…` — 2 failed | 3 passed |

Note: `mode: 'opt-out'` alone did **not** fail any test, because categories stay `enabled: false`, so nothing runs before consent; that is correct behaviour, so the leak break combines both.

## NOT RUN (item — reason)
- CI on GitHub — no repository yet (owner action).
- E2E on Playwright's bundled Chromium, Firefox, WebKit — browser download blocked in this sandbox.
- Real GTM / GA4 / Meta Pixel tags — demo uses stand-in scripts; to be checked on the pilot (TASK-004) with Tag Assistant.
- Screen-reader check (NVDA / VoiceOver) — manual, owner or pilot.
- Legal review of texts — owner action.

## Docs updated
All files under `docs/`, `README.md`, `CLAUDE.md`.

## Open questions / risks
- Working mode A or B (HANDOFF proposes A).
- `respectGpc` default (ADR-013).
- ~~Placeholder colours and cubes icon~~ — replaced with the official mark and logo palette (TASK-005, 2026-11-04).
- Scripts that already ran keep running after withdrawal until reload — documented limit.

## Suggested commit message
```
feat: @datavallis/consent 0.1.0 — compliant banner over vanilla-cookieconsent

Consent Mode v2, service presets, gated iframes, consent log client, CDN build,
sl/en/de/it/hr texts, unit + E2E compliance suite, docs.

Prompt: docs/tasks/TASK-001-consent-package.md
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Follow-up 2026-11-04 10:17 — Kockica rename and discreet button (ADR-014…017)
- Renamed visible identifiers before the first release: cookie `kockica_consent`, `dist/kockica.min.js`, `window.Kockica`, `kockica-*` classes, `data-kockica-*` attributes, `--kockica-*` tokens.
- Revisit button: 36 px, single colour (`currentColor` paths from `assets/datavallis-icon-black.svg`), translucent; `revisitPosition`; footer links via `data-kockica-preferences`.
- Credit: "Omogoča Kockica · Data Vallis" (nofollow), link to datavallis.com until `kockica.datavallis.com` exists.
- Release workflow with npm trusted publishing + runbook `docs/runbooks/publish-npm.md`.

Outputs (this session):
```
npm run check            → Tests  88 passed (88) · Start at 10:17:29 · CHECK_EXIT=0
PW_CHANNEL=chrome npx playwright test → 20 passed (22.4s) · E2E_EXIT=0
gzip dist/kockica.min.js → 20677 bytes
```
Deliberate breaks:
| Break | Broken | Restored |
| --- | --- | --- |
| `bindPreferenceLinks` not called | e2e desktop `✘ a footer link with data-kockica-preferences opens the settings` — 1 failed | 2 passed |
| revisit button width 52 px | e2e desktop `✘ the floating button is small and single-coloured` — 1 failed | 2 passed |

NOT RUN: `.github/workflows/release.yml` — needs the GitHub repo and the first manual publish (owner).
