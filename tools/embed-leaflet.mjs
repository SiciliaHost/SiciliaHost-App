#!/usr/bin/env node
// Genera src/ui/map/leafletAssets.ts con il JavaScript e il CSS di Leaflet presi da node_modules:
// la mappa nella WebView non dipende da una CDN. Rilanciare dopo un aggiornamento di leaflet.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const dist = join(dirname(require.resolve('leaflet/package.json')), 'dist');
const { version } = require('leaflet/package.json');

const js = readFileSync(join(dist, 'leaflet.js'), 'utf8').replace(/\r\n/g, '\n').replace(/\/\/# sourceMappingURL=.*$/m, '');
// Le immagini (icone dei marcatori e dei livelli) non si usano: i marcatori sono HTML/SVG.
const css = readFileSync(join(dist, 'leaflet.css'), 'utf8').replace(/\r\n/g, '\n').replace(/url\(images\/[^)]+\)/g, 'none');

writeFileSync(
  join(ROOT, 'src', 'ui', 'map', 'leafletAssets.ts'),
  `// GENERATO da tools/embed-leaflet.mjs (leaflet ${version}, BSD-2-Clause). Non modificare a mano.\n` +
    `export const LEAFLET_VERSION = ${JSON.stringify(version)};\n` +
    `export const LEAFLET_JS = ${JSON.stringify(js)};\n` +
    `export const LEAFLET_CSS = ${JSON.stringify(css)};\n`,
  'utf8'
);
console.log(`leafletAssets.ts generato (leaflet ${version}).`);
