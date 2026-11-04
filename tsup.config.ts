import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { defineConfig } from 'tsup';

const { version } = JSON.parse(readFileSync('./package.json', 'utf8')) as { version: string };
const define = { __KOCKICA_VERSION__: JSON.stringify(version) };

export default defineConfig([
  // npm package: ESM + CJS + types; vanilla-cookieconsent stays an external dependency.
  {
    entry: { index: 'src/index.ts' },
    format: ['esm', 'cjs'],
    dts: true,
    define,
    sourcemap: true,
    clean: true,
    target: 'es2020',
  },
  // CDN build: one self-contained IIFE for <script> installs (WordPress, Wix, static sites).
  {
    entry: { kockica: 'src/cdn.ts' },
    format: ['iife'],
    define,
    globalName: 'Kockica',
    minify: true,
    sourcemap: true,
    target: 'es2018',
    noExternal: ['vanilla-cookieconsent'],
    // MIT requires the copyright notice to travel with the bundled code.
    banner: {
      js: '/*! Kockica — @datavallis/consent (c) Data Vallis d.o.o., MIT. Includes vanilla-cookieconsent (c) 2020-2025 Orest Bida, MIT — https://github.com/orestbida/cookieconsent */',
    },
    outExtension: () => ({ js: '.min.js' }),
    // Language packs are fetched as lang/<code>.json instead of bundled (ADR-023).
    esbuildPlugins: [
      {
        name: 'kockica-cdn-language-loader',
        setup(build) {
          build.onResolve({ filter: /\/translations\/load$|^\.\/load$/ }, (args) =>
            args.importer.includes('translations') || args.path.includes('translations')
              ? { path: resolve(dirname(args.importer), args.path.replace(/load$/, 'load-cdn.ts')) }
              : undefined,
          );
        },
      },
    ],
  },
]);
