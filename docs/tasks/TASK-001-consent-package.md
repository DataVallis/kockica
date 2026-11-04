# TASK-001 — Consent package 0.1.0
Depends on: —
Read first: docs/00-MANIFEST.md, docs/03-DECISIONS.md (ADR-001…013), docs/01-PRODUCT-SPEC.md, docs/02-ARCHITECTURE.md

## Goal
A site owner can install the Data Vallis cookie banner with one script tag or `npm i`, and the banner meets the compliance
invariants in `docs/00-MANIFEST.md`.

## Scope
1. Package scaffold: TypeScript strict, tsup (ESM, CJS, d.ts, IIFE), ESLint, Vitest, Playwright, GitHub Actions CI.
2. `initConsent(config)` over vanilla-cookieconsent 3.3.0 with validation, opt-in defaults, equal-weight buttons.
3. Language packs sl, en, de, it, hr; overrides and extra languages via `translations`.
4. Google Consent Mode v2 defaults + updates; SSR snippet.
5. Service presets: ga4, gtm, googleAds, metaPixel, hotjar, clarity, youtube, googleMaps.
6. Consent-gated iframes with placeholder; revisit button; consent log client.
7. CDN entry with `data-*` config; theme CSS; demo page.
8. Docs per DEVELOPMENT-RULES §3.

## Decisions already made
ADR-001 … ADR-013.

## Tests
- Unit: config validation incl. boundaries (expiresAfterDays 0/1/395/396, revision −1/1.5), vanilla config compliance flags,
  Consent Mode mapping, text packs completeness, HTML escaping, state/action, log record + sending, iframes, init in jsdom.
- E2E (desktop + mobile): first visit, equal buttons, reject all, accept all, withdrawal, custom choice, iframe placeholder, a11y landmark + keyboard.
- Deliberate breaks for: equal weight, pre-ticked, escaping, Consent Mode default, opt-out leak.

## Must not touch
Nothing outside this repo.

## Allowed dependencies
vanilla-cookieconsent (runtime); typescript, tsup, vitest, jsdom, @playwright/test, eslint, @eslint/js, typescript-eslint (dev).

## Acceptance criteria
- `npm run check` and `npm run test:e2e` pass; outputs in the feedback file.
- CDN bundle ≤ 25 KB gzip.
- Feedback written; every deviation listed; docs updated.
