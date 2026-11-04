# Architecture

Status labels: **Live** · **Built** · **Planned** (see DEVELOPMENT-RULES §3).

## Components
| Part | Path | Status |
| --- | --- | --- |
| Public API `initConsent()` | `src/index.ts` | Built |
| Config validation + vanilla config builder (pure) | `src/config.ts` | Built |
| Texts: 5 language packs + builder | `src/translations/` | Built |
| Google Consent Mode v2 | `src/consent-mode.ts` | Built |
| Tracker database | `src/trackers.ts` | Built |
| Auto-blocking | `src/autoblock.ts` | Built |
| Cookie tables (shortcode + settings layer) | `src/cookie-table.ts` | Built |
| Service presets (derived from trackers) | `src/services.ts` | Built |
| Consent-gated iframes | `src/iframes.ts` | Built |
| Revisit button | `src/revisit.ts` | Built |
| Consent log client | `src/log.ts` | Built |
| CDN entry (data attributes) | `src/cdn.ts` | Built |
| Theme | `src/theme.css` → `dist/style.css` | Built |
| Consent log server | — | Planned (TASK-002) |
| CDN hosting | — | Planned (owner) |

## Runtime flow
1. Script loads (CDN from `<head>`, or `initConsent()` in an app). Config is validated; invalid config throws `DVConsentConfigError`.
2. Consent Mode `default` (all denied) is pushed to `dataLayer` immediately, and auto-blocking starts (ADR-018).
3. On `DOMContentLoaded`, detected trackers are merged into the config, then vanilla-cookieconsent starts (ADR-009): reads `kockica_consent`, shows the banner if there is no valid choice, and unblocks `<script type="text/plain" data-category>` tags for accepted categories.
4. On every load with a valid choice (`onConsent`): Consent Mode `update`, iframes applied, revisit button mounted.
5. On first choice and each change (`onFirstConsent`, `onChange`): the same, plus one log record (`sendBeacon`) and `onChange` callback.

## Build outputs
| File | For | Size (this build) |
| --- | --- | --- |
| `dist/index.js` / `index.cjs` / `index.d.ts` | npm (vanilla is an external dependency) | ~31 KB unminified |
| `dist/kockica.min.js` | CDN, self-contained IIFE, `window.Kockica` | ~26 KB gzip (budget 30 KB) |
| `dist/style.css` | both | ~6.6 KB gzip |

## Trust boundaries
- Config comes from the site owner but is still escaped: controller name and texts go through `escapeHtml`, policy URL through `safeUrl` (http(s) or `/` only).
- The log endpoint is public: the server must validate the body, rate-limit, truncate IP and ignore client-sent identity beyond `consentId`.
