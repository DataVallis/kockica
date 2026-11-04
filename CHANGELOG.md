# Changelog

## 0.2.0 — 2026-11-04
- **Automatic tracker detection and blocking** (`autoBlock`, default on): GA4, Google Ads, GTM, Meta Pixel, Hotjar,
  Clarity, LinkedIn Insight, TikTok Pixel, YouTube, Vimeo, Google Maps — in HTML and in tags added from JavaScript.
  No `services` list needed; the banner offers the categories it finds.
- `googleMode`: `'advanced'` (default) keeps Google tags loaded and cookieless via Consent Mode v2; `'basic'` blocks them.
- **Cookie tables**: shortcode `<div data-kockica-cookie-table></div>` and tables in the settings layer, localised.
- New services: `linkedinInsight`, `tiktokPixel`, `vimeo`. GA cookies listed precisely (`_ga`, `_ga_*`, `_gid`).
- Returning visitors: trackers of accepted categories start immediately on page load.
- README in English, examples with `Example Ltd.`.

## 0.1.1 — 2026-11-04
- Docs: README examples use placeholders (`my-site`, `Primer d.o.o.`, `example.com`) instead of real company names.
- Fix: `sdkVersion` in consent log records now comes from `package.json` at build time (was hard-coded).

## 0.1.0 — 2026-11-04
- First release of Kockica: opt-in banner over vanilla-cookieconsent, Google Consent Mode v2, service presets,
  consent-gated iframes, consent log client, CDN build, sl/en/de/it/hr texts, discreet revisit button.
