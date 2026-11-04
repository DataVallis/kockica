# TASK-009 — Automatic tracker detection, blocking and cookie tables
Depends on: TASK-001
Read first: docs/00-MANIFEST.md, docs/03-DECISIONS.md (ADR-018…022), docs/technical/auto-blocking.md

## Goal
A site owner adds one script tag and nothing else: Kockica detects known trackers, blocks them until consent, offers only
the categories in use, and renders the cookie table on the policy page.

## Scope
1. Tracker database (11 trackers) with URL patterns, cookies, durations, purposes in 5 languages.
2. Auto-blocking: MutationObserver + createElement hook; release on consent; returning visitors from the cookie.
3. `googleMode` 'advanced' | 'basic' (owner chose 'advanced' as default).
4. Categories from detected trackers (GTM → analytics + marketing).
5. Cookie table shortcode + tables in the settings layer.
6. CDN attributes `data-auto-block`, `data-google-mode`; README in English with `Example Ltd.`.

## Tests
Unit: patterns, blocking paths (observer, src setter, setAttribute, type guard, release, stop), rows, durations, rendering,
escaping, withDetected, cookie reader. E2E: demo/auto.html with real tag markup and stubbed third-party hosts.
Deliberate breaks: createElement hook off, never block, tables not rendered.

## Acceptance criteria
- Unmodified GA4 + Meta Pixel + YouTube page: Pixel never requested and nothing runs/renders before consent; accept starts them.
- `npm run check` + full E2E green; CDN bundle ≤ 30 KB gzip; docs and ADRs updated.
