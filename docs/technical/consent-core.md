# Consent core — how it works today (Built)

## Config → vanilla config
`resolveConfig()` validates and fills defaults (required: `siteId`, `controller.name`, `policyUrl`; `expiresAfterDays` 1–395;
`revision` integer ≥ 0; `logEndpoint` https, or http only for localhost). Categories are the union of `categories` and the
categories of the chosen service presets, always ordered functional → analytics → marketing.

`buildCookieConsentConfig()` is pure. It sets `mode: 'opt-in'`, `manageScriptTags`, `autoClearCookies`, `hideFromBots`,
`equalWeightButtons` on both layers, necessary `{ enabled: true, readOnly: true }`, every optional category `enabled: false`,
per-category services and `autoClear.cookies` from presets, and one translation per language (built-in texts + overrides via `deepMerge`).

## State and action
`toState()` turns the cookie into `{ consentId, revision, accepted, rejected, action, language, timestamp }`, restricted to the
offered categories (`necessary` always accepted). `consentAction()`: none of the optional → `reject_all`; all → `accept_all`; else `custom`.

## Consent Mode v2
`setConsentModeDefaults()` creates `dataLayer`/`gtag` if missing and pushes `consent default` (all denied, `security_storage`
granted, `wait_for_update: 500`) and `set ads_data_redaction true`. `updateConsentMode()` pushes `consent update` from accepted
categories via `toConsentMode()`. For SSR, `consentModeDefaultsSnippet()` returns the same defaults as an inline script.

## Consent log
`buildLogRecord()` → record without query string or hash; `sendLogRecord()` uses `navigator.sendBeacon` with a
`text/plain;charset=UTF-8` blob, falls back to `fetch` with `keepalive` and `no-cors`, and never throws.

## Known limits
- Scripts already executed before a withdrawal keep running until reload (cookies are erased; Meta Pixel and Clarity get their consent API called).
- `hideFromBots: true` hides the banner when `navigator.webdriver` is true (E2E tests override it).
