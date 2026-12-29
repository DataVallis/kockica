# UI and texts — how it works today (Built)

## Language packs
22 packs: `src/translations/<lang>.json`, plain `LanguageTexts` (no HTML) including `trackerPurposes` for the cookie
tables. `languages.ts` lists them. English is imported statically (`EN_TEXTS`); `loadLanguage(code)` loads any other pack
once and never rejects (failure → warning + English). Loader per build (ADR-023): `load.ts` = dynamic `import()` per pack
(npm, code-split), `load-cdn.ts` = `fetch(<script folder>/lang/<code>.json)`; tsup swaps them for the CDN build and
`scripts/build-langs.mjs` writes `dist/lang/`.

`initConsent` picks one language per page view (`pickLanguage`, codes normalised by `normalizeLanguage`; Norwegian `no`/`nn` → `nb`: `<html lang>` or browser language if listed, else the
first configured), starts loading its pack at once and builds the engine config for that language only, at DOM ready
after the pack arrived. Auto-blocking does not wait for it.

`buildTranslation()` escapes every text, fills `{purposes}`, `{controller}`, `{policyLink}`, and builds the first layer
(title, description + controller line, three buttons, footer with policy link and optional credit) and the second layer
(intro, necessary, one section per offered category, more info). Each category's `purpose` is a phrase that fits the
language's `consentDescription` sentence (e.g. Polish genitive after "w celu").

Unit tests: every pack has the same keys as `en`, no empty strings, all placeholders, every tracker described, and no
untranslated copies of English. E2E (`tests/e2e/languages.spec.ts`, `demo/languages.html?lang=xx`): every language
renders, only its own pack is fetched, a 404 pack falls back to English.

Texts are drafts pending lawyer / native-speaker review (HANDOFF owner action); the 14 packs added in 0.3.0 were written
by the agent.

## Theme
`src/theme.css` maps `--kockica-*` tokens onto vanilla's `--cc-*` variables, with a dark-mode set under `prefers-color-scheme`
(opt out with `data-kockica-theme="light"` on `<html>`). Clients restyle by overriding `--kockica-*` on `:root`.
Palette comes from the cubes mark: buttons `#1db682` with dark text (6.7:1), hover `#84d860`; links, toggles and focus use
`--kockica-strong` (`#0f7a57`, 5.3:1 on white; `#84d860` in dark mode). White text on the brand teal is only 2.6:1, so it is not used.

Phones (≤ 640 px): compact first layer. Reject all (left) and Accept all (right) side by side, same size and style —
visual order only (CSS `order`), keyboard and screen-reader order stay Accept, Reject; desktop keeps Accept first. Settings below,
tighter spacing, 14 px text (13 px at ≤ 360 px); buttons ≥ 44 px high; stacked again below 300 px. Overrides
vanilla's own mobile rules, which stack every button. Measured: Pixel 7 50 % → 39 % of the screen, iPhone SE
84 % → 61 %. Guarded by `tests/e2e/mobile-compact.spec.ts` (height share, same row, equal size, tap height,
no horizontal scroll, desktop unchanged).

## Revisit button
Not mounted, and the banner not shown (`autoShow: false`), when only necessary cookies are offered
(`hideWhenNecessaryOnly`, default true); a tracker detected later rebuilds the engine and the banner appears.

`#kockica-revisit`, fixed bottom-left (or `--right` modifier via `revisitPosition`), 36×36, translucent background, no shadow.
The icon `CUBES_SVG` in `src/revisit.ts` is the official mark from `assets/datavallis-icon-black.svg` with every fill set to
`currentColor`, so it takes the button colour (`--kockica-revisit-color`, default `#5b6475`, 5.9:1 on white; `#aab3c5` in dark mode).
A unit test checks all 15 paths match the asset and no brand colour is used. Accessible name = `revisitLabel` of the current language.

`bindPreferenceLinks()` adds one delegated click listener: any element with `data-kockica-preferences` (also added later) opens
the second layer. Sites that set `revisitButton: false` must have such a link on every page.

## Iframes
Single-page apps: after the engine starts, `watchPage()` (src/index.ts) observes added nodes and re-runs the cookie
tables and iframe gating when a `[data-kockica-cookie-table]` or `iframe[data-kockica-category]` appears (one batch per
microtask). Covered by `init.test.ts` and the late-table E2E.

`iframe[data-kockica-category][data-src]`: without consent, no `src`, hidden, with a `.kockica-iframe-placeholder` after it
(notice + "Allow and show"). With consent, `src` = `data-src`. Withdrawing removes `src` again.

## CDN entry
`src/cdn.ts` reads `data-*` attributes of its own `<script>` (`site-id`, `controller`, `policy-url`, `languages`, `services`,
`categories`, `log-endpoint`, `revision`, `cookie-domain`, `layout`, `consent-mode`, `revisit-button`, `branding`, `respect-gpc`),
injects `style.css` from the same folder and exposes `window.Kockica = { init, getApi }`. Invalid config logs an error and
leaves the page working with nothing optional loaded.
