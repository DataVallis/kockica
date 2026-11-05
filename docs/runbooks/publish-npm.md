# Runbook — publish to npm (owner)

npm org `@datavallis` exists (owner: davidtacer, 2FA on). The package name is `@datavallis/consent`; the product is **Kockica**.

## 1. First publish — once, from the owner's computer
npm can only connect GitHub Actions (trusted publishing) to a package that already exists, so 0.1.0 goes out by hand.

```bash
npm login                      # browser login, 2FA
cd consent                     # the repo
npm ci
npm run check                  # must end with no errors
npx playwright install chromium && npm run test:e2e
npm publish --access public    # scoped packages are private by default; 2FA code is asked
```
Check: https://www.npmjs.com/package/@datavallis/consent shows the new version.
jsDelivr may answer "Failed to fetch version info" for a few minutes after the very first publish (it caches the earlier
404). unpkg works at once: `https://unpkg.com/@datavallis/consent@<version>/dist/kockica.min.js`. To refresh jsDelivr open
`https://purge.jsdelivr.net/npm/@datavallis/consent@<version>/dist/kockica.min.js`.

## 2. Connect GitHub Actions (trusted publishing) — once (done 2026-11-04)
1. https://www.npmjs.com/package/@datavallis/consent → **Settings** → **Trusted Publisher** → **GitHub Actions**.
2. Organization or user `DataVallis` · Repository `kockica` · Workflow filename `release.yml` · Environment empty.
3. **Allowed actions: tick "Allow npm publish"** (the workflow runs `npm publish`; without it the publisher may only
   stage). "Allow npm dist-tag" stays off.
4. Set up connection. The fields cannot be edited later (delete and recreate instead).
5. After the first successful workflow publish: Publishing access → "Require two-factor authentication and disallow
   bypass 2fa tokens", so only the workflow or the owner with 2FA can publish.

Provenance is added automatically when the GitHub repository is **public**; with a private repo the package still publishes, without provenance.

## 3. Every later release — merge = release (ADR-024)
1. The agent's PR bumps `version` in `package.json` and adds the CHANGELOG section `## <version> — <date>`.
2. The owner merges it into `dev`. That is the only manual step.
3. The `Release` workflow sees a version that is not on npm yet, runs unit + E2E tests, publishes, then tags `v<version>`
   and creates the GitHub release from the CHANGELOG section. Merges without a version bump publish nothing.
   Progress: GitHub → Actions → Release. A failing test publishes nothing.
4. jsDelivr: purge `@<major.minor>` only for a patch inside an existing minor (section 4).

## Never put real client names in README or examples
The README is published on npmjs.com with every version and cannot be edited afterwards. Use `my-site`, `Primer d.o.o.`, `example.com`.
If it happens: publish a fixed patch, then `npm unpublish @datavallis/consent@<bad version>` (only within 72 h of publishing).

## 4. CDN for script-tag installs (no extra hosting)
jsDelivr mirrors npm automatically:
```
https://cdn.jsdelivr.net/npm/@datavallis/consent@0.1/dist/kockica.min.js
```
`@0.1` gets patch fixes; pin the full version (`@0.1.0`) for sites that must never change unannounced.
`style.css` is loaded from the same folder by the script.

## 5. Later: kockica.datavallis.com
A DNS record for the subdomain pointing at a static page (docs + demo). (Superseded in 0.4.1: `CREDIT_URL` points to datavallis.com/kockica.) When it is live, change `CREDIT_URL` in
`src/translations/index.ts` to `https://kockica.datavallis.com/` (one line, next release).
