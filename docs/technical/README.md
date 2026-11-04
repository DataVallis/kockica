# Technical docs — maintenance map

| Doc | Covers code |
| --- | --- |
| `docs/02-ARCHITECTURE.md` | whole package, runtime flow, build outputs |
| `docs/technical/consent-core.md` | `src/config.ts`, `src/index.ts`, `src/state.ts`, `src/consent-mode.ts`, `src/log.ts` |
| `docs/technical/auto-blocking.md` | `src/trackers.ts`, `src/autoblock.ts`, `src/cookie-table.ts`, `withDetected` in `src/config.ts`, `readStoredCategories` in `src/state.ts` |
| `docs/technical/ui-and-texts.md` | `src/translations/`, `src/theme.css`, `src/revisit.ts`, `src/iframes.ts`, `src/cdn.ts` |

Any PR that changes the code in the right column updates the doc in the left column.
