// Concatenate vanilla-cookieconsent's stylesheet with the Data Vallis theme into dist/style.css.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const basePath = join(dirname(require.resolve('vanilla-cookieconsent/package.json')), 'dist', 'cookieconsent.css');

const base = readFileSync(basePath, 'utf8');
const theme = readFileSync(join(root, 'src', 'theme.css'), 'utf8');
const header =
  '/*! Kockica — @datavallis/consent theme © Data Vallis d.o.o., MIT. Includes vanilla-cookieconsent CSS © Orest Bida, MIT. */\n';

mkdirSync(join(root, 'dist'), { recursive: true });
writeFileSync(join(root, 'dist', 'style.css'), `${header}${base}\n${theme}`);
console.log(`dist/style.css written (${(base.length + theme.length).toLocaleString('en')} bytes)`);
