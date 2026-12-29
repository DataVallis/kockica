# Handoff — state as of 2026-11-04 10:20 (Europe/Ljubljana)

Product: **Kockica** — cookie consent by Data Vallis. npm package: `@datavallis/consent`.

## Working mode
**Mode B for repo work (autonomous)** — standing permission 2026-11-04, owner's words: "imaš dostop do repota prosim uredi sam".
The agent branches from `dev`, opens PRs, merges to `dev` only when every CI check is green. npm publish/unpublish, `main`, DNS stay with the owner.
The agent asks the owner only for: accounts (GitHub, npm, DNS), secrets, product decisions, anything irreversible.

## Git and CI specifics
- Repository: https://github.com/DataVallis/kockica, default branch `dev`; flow `feat/* → dev → main`; releases are tags `v*`.
- CI: `.github/workflows/ci.yml` — npm ci, lint, typecheck, unit, build, bundle-size guard (≤ 25 KB gzip), Playwright E2E.
- Release: `.github/workflows/release.yml` — npm trusted publishing (OIDC), no token. Setup in `docs/runbooks/publish-npm.md`.
- Deny-list for agents: `npm publish`, DNS, ssh, `.env*`.

## When to suggest a new session
After 0.1.0 is published and the pilot site runs it, or ~3 hours of work.

## Bootstrap a fresh session
Node 22.18+ required (`.nvmrc`, `devEngines`); Node 20 fails in vitest/undici with `Cannot read properties of undefined (reading 'bind')`.
```bash
npm ci
npm run check
npx playwright install chromium   # or: PW_CHANNEL=chrome with Google Chrome installed
npm run test:e2e
```
Known quirk: E2E overrides `navigator.webdriver`, otherwise `hideFromBots` hides the banner.

## Repo / environments
Package only. Demo: `npm run demo` → http://localhost:4321/demo/. CDN after publish:
`https://cdn.jsdelivr.net/npm/@datavallis/consent@0.1/dist/kockica.min.js`.

## Done
- 2026-12-29 — 0.6.0 (PR `feat/necessary-only-and-mobile-order`): no banner on necessary-only sites (`hideWhenNecessaryOnly`), phones show Reject left / Accept right. 296 unit + 122 E2E green.
- 2026-12-26 — 0.5.2 (PR `feat/compact-mobile-banner`): compact first layer on phones (Accept/Reject in one row). 293 unit + 116 E2E green. US no-banner mode discussed and dropped by the owner.
- 2026-11-05 — 0.5.1 (PR `feat/legal-notice-adsense`): console warning for AdSense / Ad Manager (no TCF), README legal notice, snippets `@0.5`. Terms of Service draft for paid services is a Claude Doc (owner: lawyer review).
- 2026-11-05 — 0.5.0 (PR `feat/auto-reconsent`): automatic re-consent on new categories, GTM offers every category, log `trigger` (ADR-025). 289 unit + 98 E2E green. 0.4.1: credit links to datavallis.com/kockica.
- 2026-11-04 — 0.4.0 (PR `feat/nordic-languages`): sv, fi, nb packs; `no`/`nn` → `nb`. 280 unit + 88 E2E green. Merge publishes automatically.
- 2026-11-04 — 0.3.2 (PR `docs/agents-md`): `AI-INSTALL.md` in the package, linked from README, for AI agents installing Kockica on a site. Merging it is the first automatic release (ADR-024).
- 2026-11-04 — 0.3.1 published by the owner (manually). Trusted publishing connected (DataVallis/kockica, release.yml, npm publish allowed); first release through it: the next version bump merged into `dev` (merge = release, ADR-024). Beachrex integration prompt handed to the owner's dev agent (remove CookieYes, install Kockica).
- 2026-11-04 — 0.3.0 published by the owner. 0.3.1 (PR `fix/spa-cookie-table`): tables / gated iframes added by a client-side router; README Next.js setup. Next: Beachrex (Next.js) on dev.
- 2026-11-04 — TASK-011 (0.3.0): 19 languages, per-page lazy language loading (ADR-023). 257 unit + 78 E2E green. PR on `feat/TASK-011-all-languages`; owner publishes 0.3.0.
- 2026-11-04 — datavallis.com pilot live (owner, `data-languages="en"`).
- 2026-11-04 — 0.2.0 published by the owner (npm `latest`, jsDelivr lists it). Registry now: 0.1.1, 0.2.0 (0.1.0 and 0.0.0-stage unpublished). Node 22.18+ required for development (PR #3).
- 2026-11-04 — TASK-009 (0.2.0): automatic tracker detection + blocking, cookie table shortcode, `googleMode` (owner chose 'advanced'). 155 unit + 36 E2E green. PR on `feat/TASK-009-auto-detect`.
- 2026-11-04 — 0.1.1 published by the owner (placeholders). Still to do: `npm unpublish` 0.1.0 and 0.0.0-stage.
- 2026-11-04 — 0.1.0 published to npm by the owner. README contained real company names → 0.1.1 prepared with placeholders; plan: publish 0.1.1, then `npm unpublish @datavallis/consent@0.1.0` (allowed within 72 h). Registry also lists `0.0.0-stage` (origin unknown — owner to confirm).
- 2026-11-04 — Kockica rename (ADR-014, ADR-016), discreet single-colour revisit button + footer-link option (ADR-015), release workflow (ADR-017). 88 unit + 20 E2E green.
- 2026-11-04 — TASK-005: official cubes mark (colour, black, white in `assets/`), palette from the logo.
- 2026-11-04 — TASK-001: package 0.1.0, compliance suite, docs. Feedback: `docs/tasks/TASK-001.feedback.md`.

## Owner's open actions
1. Create the GitHub repo (e.g. `datavallis/kockica`), push this folder, default branch `dev`. Check: first CI run is green.
2. ~~npm organisation `@datavallis`~~ — done (davidtacer, 2FA on).
3. ~~First npm publish~~ (0.1.0 done). ~~Publish 0.1.1/0.2.0, unpublish 0.1.0~~ done; connect trusted publishing — `docs/runbooks/publish-npm.md` §2.
4. Lawyer review of the sl/en banner texts (`src/translations/sl.ts`, `en.ts`).
5. Confirm working mode A/B and the `respectGpc` default (ADR-013).
6. Approve the dependencies listed in the TASK-001 feedback.
7. `CREDIT_URL` points to https://datavallis.com/kockica (0.4.1). A `kockica.datavallis.com` subdomain is not needed for now.

## Parked ideas
Cookie scanner, dashboard, IAB TCF, geo-targeting (from the original CookieYes-style plan).

## Next
Next: owner merges TASK-011 PR, publishes 0.3.0 → multilingual client site → TASK-004 pilot on datavallis.com (one script tag, nothing else) → TASK-010 site scanner → TASK-002 consent log service.
Latest TASK: TASK-010 · Latest ADR: ADR-022

## Open items
- A multilingual pilot site will need 10 more languages beyond the 5 built in.
- Credit link points to datavallis.com until the subdomain exists.
