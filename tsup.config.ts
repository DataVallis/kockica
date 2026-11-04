import { defineConfig } from 'tsup';

export default defineConfig([
  // npm package: ESM + CJS + types; vanilla-cookieconsent stays an external dependency.
  {
    entry: { index: 'src/index.ts' },
    format: ['esm', 'cjs'],
    dts: true,
    sourcemap: true,
    clean: true,
    target: 'es2020',
  },
  // CDN build: one self-contained IIFE for <script> installs (WordPress, Wix, static sites).
  {
    entry: { kockica: 'src/cdn.ts' },
    format: ['iife'],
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
  },
]);
