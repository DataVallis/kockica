# TASK-011 feedback
Status: DONE (pending PR merge and 0.3.0 publish by the owner)

## What I implemented
All five scope items. Version 0.3.0.

## Files changed (path — why)
- `src/translations/*.json` — 19 packs (5 converted from TS, 14 new) incl. `trackerPurposes`.
- `src/translations/{languages,load,load-cdn,index,types}.ts` — language list, loaders, `loadLanguage`, `EN_TEXTS`.
- `src/trackers.ts` — purposes removed (now in packs).
- `src/config.ts` — `pickLanguage`, build one language (`only`).
- `src/index.ts` — pick + load the page language, start the engine after it; blocking unchanged.
- `src/cdn.ts` — pack base URL from the script URL.
- `tsup.config.ts`, `scripts/build-langs.mjs`, `package.json` — CDN loader swap, `dist/lang/`.
- `demo/languages.html`, `tests/e2e/languages.spec.ts`, `tests/unit/*` — tests.
- `.github/workflows/ci.yml` — pack size guard (≤ 3 KB gzip each).
- README, CHANGELOG, ADR-023, product spec, technical/ui-and-texts.md, tasks.

## Proof
- `npm run check`: 257 unit tests; E2E 78 (desktop + mobile), incl. 19 languages × 2.
- CDN bundle 21.7 KB gzip (was 26.2 KB); packs 1.4–1.9 KB gzip.
- Deliberate breaks caught: CDN loader swap disabled (bundle 45.7 KB, E2E pl fails); tracker purpose deleted from `el`
  (unit fails); `sq` replaced by English (unit fails).

## Deviations
- Italian keeps "cookie policy" (common Italian usage); allowed explicitly in the untranslated-copy test.

## Open
- 14 new packs need native-speaker / lawyer review.
- Hungarian/Slavic plural forms: `serviceCounter` has only singular|plural (engine limit).
