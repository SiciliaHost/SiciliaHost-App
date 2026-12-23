// Legge da Commons licenza, autore e miniatura di ogni file scelto in `picks.mjs` e scrive `gallery.json`.
// Si ferma se un file non passa le regole. Rete richiesta: `node tools/guide-catalog/gallery.mjs`
// (riusa ciò che è già in `gallery.json`; per rileggere tutto si cancella il file).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { fileInfo, usable } from './commons.mjs';
import { COVERS, DISH_PHOTOS, GALLERY } from './picks.mjs';

const OUT = join(dirname(fileURLToPath(import.meta.url)), 'gallery.json');
const today = new Date().toISOString().slice(0, 10);
const known = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {};
const wanted = [...new Set([...Object.values(COVERS), ...Object.values(GALLERY).flat(), ...Object.values(DISH_PHOTOS).flat()])];
const missing = wanted.filter((f) => !known[f]);
const infos = missing.length ? await fileInfo(missing.map((f) => `File:${f}`), [960]) : new Map();
const problems = [];

for (const file of missing) {
  const info = infos.get(`File:${file}`);
  // Sotto i 960 px di larghezza Wikimedia non ha le miniature richieste.
  if (!info || !usable({ ...info, height: Math.max(info.height, 500), width: info.width }) || info.width < 961 || Math.max(info.width, info.height) < 1000) {
    problems.push(`${file}: ${info ? `${info.licenseName} ${info.mime} ${info.width}×${info.height}` : 'non trovato'}`);
    continue;
  }
  known[file] = {
    file,
    url: info.thumbs[960],
    width: info.width,
    height: info.height,
    author: info.author,
    license: info.licenseName,
    licenseKind: info.licenseKind,
    licenseUrl: info.licenseUrl,
    sourceUrl: info.descriptionUrl,
    checkedAt: today,
  };
}

const kept = Object.fromEntries(wanted.filter((f) => known[f]).sort().map((f) => [f, known[f]]));
writeFileSync(OUT, JSON.stringify(kept, null, 2) + '\n');
console.log(`gallery: ${Object.keys(kept).length}/${wanted.length} file`);
if (problems.length) {
  console.error(`scartati:\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
