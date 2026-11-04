# Manifest — rules for agents on this repo

Base rules: `docs/DEVELOPMENT-RULES.md`. This file adds what is specific to `@datavallis/consent`.

## Product in one line
A Data Vallis-branded, EU-compliant cookie banner for client websites: npm package + one-script CDN build.

## Stack (fixed — new dependencies need owner approval)
- TypeScript (strict), runtime dependency: `vanilla-cookieconsent` 3.3.0 (pinned, ADR-003).
- Build: tsup (ESM, CJS, d.ts, IIFE) + `scripts/build-css.mjs`.
- Tests: Vitest + jsdom (unit), Playwright (E2E, desktop + mobile).
- Lint: ESLint 10 + typescript-eslint.
- CI: GitHub Actions (`.github/workflows/ci.yml`).

## Never
- Copy CookieYes (or any other CMP) code, texts, icons or cookie lists.
- Turn an optional category on by default, add a pre-ticked toggle, or style Accept differently from Reject.
- Send IP, user agent, e-mail or any other personal data from the browser in the log.
- Weaken or skip a compliance E2E test (`tests/e2e/consent.spec.ts`) to get green.
- Publish to npm, deploy to a CDN, or change DNS — owner only.

## Compliance invariants (each has a test)
| Invariant | Test |
| --- | --- |
| Nothing optional runs before consent | e2e "first visit" |
| Consent Mode default is denied before any tag | unit init + e2e "first visit" |
| Reject leaves only `kockica_consent` | e2e "Reject all" |
| Accept and Reject look identical | unit config + e2e "equal size and style" |
| No pre-ticked categories | unit config + e2e "custom choice" |
| Withdrawal clears optional cookies | e2e "withdrawal" |
| Controller and purposes on the first layer | unit translations + e2e "first visit" |
| HTML in config cannot inject markup | unit translations |
| Known trackers in unmodified HTML/JS never run before consent | e2e auto-detect "before consent", "Reject all" |
| Returning visitor's accepted trackers start on load | e2e auto-detect "returning visitor" |
| Cookie table lists detected cookies | unit cookie-table + e2e "cookie table shortcode" |

## Commands
- `npm run check` — lint, typecheck, unit tests, build.
- `npm run test:e2e` — Playwright (needs `npx playwright install chromium`, or `PW_CHANNEL=chrome` with Google Chrome installed).
- `npm run demo` — demo at http://localhost:4321/demo/.

## Language
Code, docs, commits: English. Conversation with the owner: Slovenian.
