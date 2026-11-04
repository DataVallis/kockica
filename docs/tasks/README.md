# Tasks

| Task | Title | Depends on | Status |
| --- | --- | --- | --- |
| TASK-001 | Consent package 0.1.0: wrapper, texts, Consent Mode v2, presets, iframes, log client, CDN build, tests, docs | — | DONE (local), PARTIAL until repo + CI exist |
| TASK-002 | Consent log service: `POST /v1/records`, IP truncation, country, rate limit, Postgres, CSV export, retention | 001 | Planned |
| TASK-003 | Publish: npm `@datavallis/consent@0.1.0` + release workflow (trusted publishing) + jsDelivr | 001, owner accounts | Ready — runbook `docs/runbooks/publish-npm.md`, owner publishes |
| TASK-004 | Pilot install on datavallis.com (done 2026-11-04), then a multilingual client site (languages: TASK-011) | 003 | In progress |
| TASK-005 | Official Data Vallis cubes mark + palette; discreet single-colour revisit button; Kockica rename | owner files | DONE |
| TASK-006 | `@datavallis/consent-react`: `<ConsentGate>`, `useConsent()`, Next.js SSR (no banner flicker for returning visitors) | 001 | Planned |
| TASK-007 | Cookie table per category in the second layer (from presets + site-specific cookies) | 001 | Planned |
| TASK-008 | WordPress plugin (thin wrapper around the CDN build) | 003 | Planned |
| TASK-009 | Automatic tracker detection + blocking, cookie table shortcode, `googleMode` (0.2.0) | 001 | DONE (PR) |
| TASK-011 | All 19 languages of a multilingual client site; per-page lazy language loading (0.3.0) | 009 | DONE (PR) |
| TASK-010 | Site scanner: crawl all pages (Playwright), publish the full cookie list as JSON the table can read | 009 | Planned |

Latest TASK: TASK-010 · Latest ADR: ADR-022
