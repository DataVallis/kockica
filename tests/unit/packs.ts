import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { LanguageTexts } from '../../src/translations';

/** Every language pack file, read straight from disk (tests check the files the build ships). */
const dir = join(__dirname, '../../src/translations');
export const PACKS: Record<string, LanguageTexts> = Object.fromEntries(
  readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => [f.replace(/\.json$/, ''), JSON.parse(readFileSync(join(dir, f), 'utf8')) as LanguageTexts]),
);
