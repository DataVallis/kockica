# Cheat sheet (owner)

| What | Where |
| --- | --- |
| Demo locally | `npm run demo` → http://localhost:4321/demo/ (log records: http://localhost:4321/log) |
| All checks | `npm run check` |
| E2E | `npm run test:e2e` (or `PW_CHANNEL=chrome npm run test:e2e` with Google Chrome) |
| npm package name | `@datavallis/consent` (org `@datavallis` to be created by owner) |
| CDN | not set up yet — owner decision (BunnyCDN / Cloudflare / jsDelivr from npm) |
| Consent log endpoint | not built yet (TASK-002) |
| Secrets | none in this repo. Future: `NPM_TOKEN` in GitHub Actions secrets (owner) |
