# Kockica — cookie consent by Data Vallis

`@datavallis/consent` · Cookie consent for EU sites by [Data Vallis](https://datavallis.com): a GDPR / ePrivacy / ZEKom-2 ready banner,
Google Consent Mode v2, presets for common services, consent-gated iframes and an optional consent log.
Built on the MIT-licensed [vanilla-cookieconsent](https://github.com/orestbida/cookieconsent) (see `NOTICE`).

> Default texts are drafts and must be reviewed by a data-protection lawyer before commercial use.
> This package helps you comply; it is not legal advice.

## What it does out of the box

- **Opt-in.** Nothing optional runs before consent. No pre-ticked boxes.
- **Accept all / Reject all / Settings** on the first layer, Accept and Reject with identical styling (EDPB Cookie Banner Taskforce).
- **Controller and purposes** named on the first layer (ZEKom-2, art. 225/1).
- **Google Consent Mode v2:** all signals `denied` by default, updated on every choice (`ad_storage`, `ad_user_data`, `ad_personalization`, `analytics_storage`, …).
- **Withdrawal** as easy as consent: a small, single-colour button (Data Vallis cubes) or your own footer link reopens the settings; rejecting clears the services' cookies.
- **Consent log:** one record per choice sent to your endpoint, with no IP or other personal data from the browser.
- **Languages:** sl, en, de, it, hr built in; add any other language with `translations`.

## Install — npm (React, Next.js, any bundler)

```bash
npm i @datavallis/consent
```

```ts
import { initConsent } from '@datavallis/consent';
import '@datavallis/consent/style.css';

initConsent({
  siteId: 'beachrex',
  controller: { name: 'Beachrex d.o.o., Ljubljana' },
  policyUrl: '/politika-piskotkov',
  languages: ['sl', 'en', 'de'],
  services: ['ga4', 'metaPixel', 'youtube'],
  logEndpoint: 'https://consent-log.example.com/v1/records',
});
```

Call it once, client-side, as early as possible. With server rendering, also put the Consent Mode defaults
into `<head>` **before** Google Tag Manager so they are set even before the bundle loads:

```tsx
// app/layout.tsx (Next.js App Router)
import { consentModeDefaultsSnippet } from '@datavallis/consent';

<head>
  <script dangerouslySetInnerHTML={{ __html: consentModeDefaultsSnippet() }} />
  {/* GTM after this line */}
</head>
```

## Install — one script tag (WordPress, Wix, static sites)

First in `<head>`, before GTM and any blocked script:

```html
<script
  src="https://cdn.jsdelivr.net/npm/@datavallis/consent@0.1/dist/kockica.min.js"
  data-site-id="korosica"
  data-controller="Hotel Korošica d.o.o."
  data-policy-url="/politika-piskotkov"
  data-languages="sl,en"
  data-services="ga4,googleMaps"
  data-log-endpoint="https://consent-log.example.com/v1/records"
></script>
```

The stylesheet `style.css` next to the script is loaded automatically. `window.Kockica.getApi()` returns the API.

## Changing consent later

By default a small single-colour button with the Data Vallis cubes sits in the bottom-left corner (`revisitPosition: 'right'`
moves it). If a site does not want it, set `revisitButton: false` (CDN: `data-revisit-button="false"`) and add a link anywhere,
typically in the footer — any element with `data-kockica-preferences` opens the settings:

```html
<a href="#" data-kockica-preferences>Nastavitve piškotkov</a>
```

The law needs withdrawal to be always available and as easy as consent; a footer link on every page meets that.

## Blocking scripts until consent

Change the script's `type` to `text/plain` and add the category (and optionally the service):

```html
<script type="text/plain" data-category="analytics" data-service="ga4"
        src="https://www.googletagmanager.com/gtag/js?id=G-XXXX"></script>
<script type="text/plain" data-category="marketing" data-service="metaPixel">
  /* Meta Pixel snippet */
</script>
```

Google tags can also stay unblocked and be governed by Consent Mode v2 instead; that is Google's recommended setup.

## Consent-gated iframes (YouTube, Google Maps)

Use `data-src`, **never** `src`, so nothing loads before consent:

```html
<iframe data-kockica-category="marketing" data-src="https://www.youtube-nocookie.com/embed/VIDEO_ID" title="Video"></iframe>
```

Without consent a placeholder with an "Allow and show" button is displayed instead.

## Options

| Option | Default | |
| --- | --- | --- |
| `siteId` | — (required) | Sent with every log record |
| `controller.name` | — (required) | Shown in the banner |
| `policyUrl` | — (required) | Linked from the banner |
| `languages` | `['sl', 'en']` | First = fallback |
| `autoDetectLanguage` | `'document'` | Or `'browser'` |
| `services` | `[]` | `ga4`, `gtm`, `googleAds`, `metaPixel`, `hotjar`, `clarity`, `youtube`, `googleMaps` |
| `categories` | derived | Extra of `functional`, `analytics`, `marketing` |
| `consentMode` | `true` | Google Consent Mode v2 |
| `logEndpoint` | none | HTTPS URL; logging is off without it |
| `revision` | `0` | Bump to ask everyone again |
| `expiresAfterDays` | `182` | 1–395 |
| `cookieDomain` | current host | `.example.com` shares consent across subdomains |
| `layout` / `position` | `'box'` / `'bottom left'` | `'bar'` / `'bottom'` |
| `revisitButton` | `true` | Small floating settings button |
| `revisitPosition` | `'left'` | `'right'` |
| `branding` | `true` | "Omogoča Kockica · Data Vallis" credit in the banner footer (nofollow) |
| `respectGpc` | `false` | Honour Global Privacy Control |
| `translations` | — | Per-language overrides, merged over built-in texts |
| `onChange` | — | `(state) => void` after every choice |

Languages without a built-in pack (e.g. `fr`) fall back to English for any text you do not override.

## Consent log contract

`POST logEndpoint`, body is JSON sent as `text/plain;charset=UTF-8` (no CORS preflight):

```json
{
  "siteId": "beachrex",
  "consentId": "8c0e…",
  "revision": 0,
  "action": "accept_all | reject_all | custom",
  "accepted": ["necessary", "analytics"],
  "rejected": ["marketing"],
  "language": "sl",
  "page": "https://beachrex.com/plaze/piran",
  "timestamp": "2026-11-04T09:00:00.000Z",
  "sdkVersion": "0.1.0"
}
```

The server adds the truncated IP and country. The receiving service is a separate task (see `docs/tasks/README.md`).

## Development

```bash
npm ci
npm run check            # lint + typecheck + unit tests + build
npx playwright install chromium && npm run test:e2e
npm run demo             # http://localhost:4321/demo/
```

Publishing: `docs/runbooks/publish-npm.md`.

Project rules: `docs/DEVELOPMENT-RULES.md`. Current state: `docs/HANDOFF.md`.

## License

MIT © Data Vallis d.o.o. Kockica and the Data Vallis cubes mark are brands of Data Vallis d.o.o. Includes vanilla-cookieconsent © Orest Bida (MIT) — see `NOTICE`.
