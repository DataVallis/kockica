# TASK-009 feedback
Status: DONE (pending PR merge by the owner)

## What I implemented
See the task spec; all six scope items. Version 0.2.0.

## Files changed (path — why)
- `src/trackers.ts` (new) — tracker database.
- `src/autoblock.ts` (new) — detection and blocking.
- `src/cookie-table.ts` (new) — rows, rendering, shortcode.
- `src/services.ts` — presets derived from trackers.
- `src/config.ts` — `autoBlock`, `googleMode`, `withDetected`, cookie tables in the settings layer.
- `src/index.ts` — wiring; engine config built at DOM ready from detected trackers.
- `src/state.ts` — `readStoredCategories`.
- `src/translations/*` — table texts in 5 languages; cookie tables in sections.
- `src/cdn.ts`, `src/types.ts` — new options.
- `demo/auto.html`, `demo/auto-basic.html` — real tag markup.
- `tests/unit/{trackers,autoblock,cookie-table}.test.ts`, `tests/e2e/auto-detect.spec.ts`; `tests/unit/config.test.ts` (GA cookie list).
- README, CHANGELOG, docs (ADR-018…022, technical/auto-blocking.md, architecture, manifest, handoff, tasks), CI size budget.

## Deviations from the task (and why)
- **HTML-embedded iframes / preload-scanned scripts may send one early request** (ADR-020). Found by repeating E2E runs:
  YouTube was requested in 3 of 16 runs. Fixed what JS can fix (iframe replaced by a never-navigated clone → content never
  loads); tests assert no frame content, no script execution, no cookies, ≤ 1 early request. README states the limit.
- CDN bundle 26.2 KB gzip → budget raised to 30 KB (ADR-022).
- Table order follows the database, not the browser's cookie order (stable output).

## New dependencies
None.

## Test results (real outputs, this session)
          Tests  155 passed (155)
       Start at  11:26:31
    CHECK_EXIT=0
    PW_CHANNEL=chrome npx playwright test → 36 passed (44.4s) · E2E_EXIT=0
    auto-detect.spec.ts desktop --repeat-each=6 → 48 passed
    gzip dist/kockica.min.js → 26214 bytes

## Deliberate breaks
| Break | Broken | Restored |
| --- | --- | --- |
| createElement hook not installed | ✘ before consent, ✘ Reject all (Pixel requested) — 2 failed | 2 passed |
| `shouldBlock` always false | ✘ before consent, ✘ Reject all — 2 failed | 2 passed |
| tables not rendered | ✘ cookie table shortcode — 1 failed | 1 passed |

## NOT RUN
- Firefox, Safari — Playwright browsers cannot be downloaded in this sandbox; CI runs Chromium only.
- Real Google / Meta servers — stubbed in E2E; check on the pilot with Tag Assistant and the Meta Pixel Helper.

## Open questions / risks
- `googleMode: 'advanced'` default is the owner's product decision (ADR-019); some DPAs view cookieless pings critically.
- Unknown trackers are not auto-blocked; the database needs care as vendors change URLs.

## Review round 1 — CI on PR #2 (2026-11-04)
CI failed on **mobile only**: "Settings" could not be clicked; with `actionTimeout` the log showed "Accept all … intercepts
pointer events". Reproduced locally with CI's wider font (DejaVu): the new cookie table made the page wider than the
phone, the browser zoomed out and the fixed banner ran off the bottom and right edge (footer with policy link hidden).

Fix:
- table wrapped in `.kockica-cookie-table__scroll` (own horizontal scroll) + basic table styles in `theme.css`;
- first layer capped at the screen height and scrolls inside itself (`#cc-main .cm { max-height: …dvh }`).
- Regression test "the generated cookie table never makes the page wider than the screen" at 320 px width.

Deliberate break: scroll box removed → desktop ✘ + mobile ✘ (2 failed) → restored → 6 passed (`--repeat-each=3`).
The first version of that test measured during the banner's slide-in animation and passed on a broken build; fixed by
polling until the banner settles and by measuring `scrollWidth − clientWidth` (phones grow `innerWidth` with overflow).

Outputs after the fix (this session):
    npm run check → Tests 155 passed (155) · Start at 11:54:39 · CHECK_EXIT=0
    PW_CHANNEL=chrome npx playwright test → 38 passed · E2E_EXIT=0
    gzip dist/kockica.min.js → 26227 bytes
