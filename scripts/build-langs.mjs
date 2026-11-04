// CDN build: copy every non-English language pack to dist/lang/<code>.json (minified). kockica.min.js fetches the one
// a page needs from next to itself (ADR-023). English is bundled into the script.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'src', 'translations');
const out = join(root, 'dist', 'lang');
mkdirSync(out, { recursive: true });

const files = readdirSync(src).filter((f) => f.endsWith('.json') && f !== 'en.json');
for (const file of files) {
  writeFileSync(join(out, file), JSON.stringify(JSON.parse(readFileSync(join(src, file), 'utf8'))));
}
console.log(`dist/lang: ${files.length} language packs`);
