# Auto-blocking and cookie tables — how it works today (Built)

## Tracker database — `src/trackers.ts`
One entry per tracker: id, label, provider, category, script URL patterns, iframe URL patterns, cookies (name or pattern,
display name, duration, first/third party), purpose in en/sl/de/it/hr, optional consent hooks (Meta, Clarity).
Flags: `google` (GA4, Ads, GTM — follow `googleMode`), `neverBlock` (GTM). Everything else derives from it:
service presets (`src/services.ts`), banner categories, cookie erasing on reject, tables.

## Blocking — `src/autoblock.ts`
`startAutoBlocking()` runs synchronously inside `initConsent()` (the CDN script calls it while `<head>` is parsed):
1. Existing `script[src]` / `iframe[src]` are scanned (scripts above Kockica are only detected, they already ran).
2. A `MutationObserver` on `document.documentElement` (subtree) inspects every added script / iframe.
   Script match + category not allowed → `type="text/plain"` + `data-kockica-blocked="<id>"`.
   Iframe match → replaced by a clone without `src`, with `data-src` and `data-kockica-category`; `src/iframes.ts` then
   shows the placeholder and restores `src` on consent.
3. `document.createElement` is wrapped: for script elements, the instance's `src`, `type` and `setAttribute` are
   intercepted, so a snippet that builds a script in JavaScript is blocked at `src` assignment, and a later `type`
   assignment cannot unblock it.
4. Firefox `beforescriptexecute` is cancelled for blocked scripts (extra safety net).
`release(accepted)` re-creates connected blocked scripts as fresh elements (a type change never runs a connected script)
and restores the type of not-yet-inserted ones. Called from every consent refresh.

"Allowed" before the engine starts = categories read from the `kockica_consent` cookie (`readStoredCategories`, same
revision only), so returning visitors get accepted trackers immediately.

`shouldBlock`: never for `neverBlock`; for `google` trackers only in `googleMode: 'basic'`.

## Banner categories
At `DOMContentLoaded`, `withDetected()` merges detected tracker ids into `services`; categories = those of the services +
`categories` option; GTM adds analytics and marketing. Trackers detected after the banner opened stay blocked unless
their category was offered and accepted.

## Cookie tables — `src/cookie-table.ts`
`buildCookieRows()`: consent cookie (necessary) + cookies of configured/detected trackers + trackers inferred from
cookies visible in `document.cookie`; unknown visible cookies under `other`. Database order. Durations via
`Intl.NumberFormat` unit formatting, `null` = "Session". `renderCookieTables()` fills every `[data-kockica-cookie-table]`;
re-rendered on every consent refresh and when a tracker is detected late. The same rows (without `other`) go into the
settings layer as vanilla `cookieTable`s.

## Known limits (ADR-020, ADR-021)
- HTML `<iframe src>` and preload-scanned `<script src>` may send one request before blocking; content never loads or runs.
- Only known trackers are auto-blocked.
- Tables cover the current page plus cookies already in the browser; a crawler (TASK-010) is needed for the whole site.
- Firefox / Safari not covered by the E2E suite (Chromium only).
