# TASK-011 — All languages of a multilingual client site

Goal: the banner speaks every language of a 19-language client site, without making every visitor download all of them.

Scope:
1. Packs for fr, es, pt, nl, da, pl, cs, sk, hu, bg, uk, ru, el, sq (en, sl, de, hr, it exist).
2. Tracker purposes move into the packs.
3. Load only the page's language (CDN: JSON next to the script; npm: code-split chunks). English bundled as fallback.
4. Tests: pack completeness, every language rendered in a browser, one pack fetched per page, failed load → English.
5. Docs: ADR, README, CHANGELOG (0.3.0, breaking export change).
