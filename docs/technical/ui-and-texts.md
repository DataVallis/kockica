# UI and texts — how it works today (Built)

## Language packs
`src/translations/<lang>.ts` export plain `LanguageTexts` (no HTML). `buildTranslation()` escapes every text, fills
`{purposes}`, `{controller}`, `{policyLink}`, and builds the first layer (title, description + controller line, three buttons,
footer with policy link and optional credit) and the second layer (intro, necessary, one section per offered category, more info).
A unit test checks every pack has the same keys as `sl`, no empty strings and all placeholders.

Texts are drafts pending lawyer review (HANDOFF owner action).

## Theme
`src/theme.css` maps `--kockica-*` tokens onto vanilla's `--cc-*` variables, with a dark-mode set under `prefers-color-scheme`
(opt out with `data-kockica-theme="light"` on `<html>`). Clients restyle by overriding `--kockica-*` on `:root`.
Palette comes from the cubes mark: buttons `#1db682` with dark text (6.7:1), hover `#84d860`; links, toggles and focus use
`--kockica-strong` (`#0f7a57`, 5.3:1 on white; `#84d860` in dark mode). White text on the brand teal is only 2.6:1, so it is not used.

## Revisit button
`#kockica-revisit`, fixed bottom-left (or `--right` modifier via `revisitPosition`), 36×36, translucent background, no shadow.
The icon `CUBES_SVG` in `src/revisit.ts` is the official mark from `assets/datavallis-icon-black.svg` with every fill set to
`currentColor`, so it takes the button colour (`--kockica-revisit-color`, default `#5b6475`, 5.9:1 on white; `#aab3c5` in dark mode).
A unit test checks all 15 paths match the asset and no brand colour is used. Accessible name = `revisitLabel` of the current language.

`bindPreferenceLinks()` adds one delegated click listener: any element with `data-kockica-preferences` (also added later) opens
the second layer. Sites that set `revisitButton: false` must have such a link on every page.

## Iframes
`iframe[data-kockica-category][data-src]`: without consent, no `src`, hidden, with a `.kockica-iframe-placeholder` after it
(notice + "Allow and show"). With consent, `src` = `data-src`. Withdrawing removes `src` again.

## CDN entry
`src/cdn.ts` reads `data-*` attributes of its own `<script>` (`site-id`, `controller`, `policy-url`, `languages`, `services`,
`categories`, `log-endpoint`, `revision`, `cookie-domain`, `layout`, `consent-mode`, `revisit-button`, `branding`, `respect-gpc`),
injects `style.css` from the same folder and exposes `window.Kockica = { init, getApi }`. Invalid config logs an error and
leaves the page working with nothing optional loaded.
