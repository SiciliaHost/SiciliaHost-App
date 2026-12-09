// Compone il catalogo: elenco curato (`seed.mjs`) + dati risolti da Wikidata/Commons (`resolved.json`)
// + testi in quattro lingue (`texts.mjs`) → `src/features/guide/catalog/catalog.generated.json`.
// Nessuna rete: `node tools/guide-catalog/build.mjs`. Si ferma se manca qualcosa (coordinate, testo, licenza).
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { SEED } from './seed.mjs';
import { SUMMARIES } from './texts.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const resolved = JSON.parse(readFileSync(join(HERE, 'resolved.json'), 'utf8'));
const OUT = join(HERE, '..', '..', 'src', 'features', 'guide', 'catalog', 'catalog.generated.json');
const LANGS = ['it', 'en', 'fr', 'pl'];
const problems = [];

/** Miniature a 500 e 960 px anche per i file larghi poco più di 900 px, che Commons restituisce non ridimensionati. */
function thumbs(photo) {
  const clean = (u) => u.replace(/\?.*$/, '');
  const url = clean(photo.url);
  if (/\/960px-[^/]+$/.test(url)) return { url, thumbUrl: url.replace(/\/960px-/, '/500px-') };
  const m = url.match(/^(https:\/\/upload\.wikimedia\.org\/wikipedia\/commons)\/([0-9a-f]\/[0-9a-f]{2})\/([^/]+)$/);
  if (!m) throw new Error(`miniatura non ricavabile: ${url}`);
  const size = (w) => `${m[1]}/thumb/${m[2]}/${m[3]}/${w}px-${m[3]}${/\.(tiff?|svg)$/i.test(m[3]) ? '.png' : ''}`;
  return { url: size(960), thumbUrl: size(500) };
}

const places = SEED.map((seed) => {
  const r = resolved[seed.id];
  if (!r || r.error) {
    problems.push(`${seed.id}: non risolto (${r?.error ?? 'assente'})`);
    return null;
  }
  const summary = SUMMARIES[seed.id];
  if (!summary || LANGS.some((l) => !summary[l]?.trim())) problems.push(`${seed.id}: testo mancante in una lingua`);
  const coordinates = seed.coordinates ?? r.coordinates;
  if (!coordinates) problems.push(`${seed.id}: senza coordinate`);
  return {
    id: seed.id,
    name: seed.name,
    category: seed.category,
    zone: seed.zone,
    tags: seed.tags,
    visitMinutes: seed.visit,
    ...(seed.ref ? { ref: seed.ref } : {}),
    coordinates,
    coordinatesSource: r.wikidata,
    wikipedia: r.wikipedia,
    wikidata: r.wikidata,
    ...(r.officialUrl && !seed.noOfficialUrl ? { officialUrl: r.officialUrl } : {}),
    summary,
    photo: r.photo && !seed.noPhoto
      ? {
          file: r.photo.file,
          ...thumbs(r.photo),
          width: r.photo.width,
          height: r.photo.height,
          author: r.photo.author,
          license: r.photo.license,
          licenseKind: r.photo.licenseKind,
          licenseUrl: r.photo.licenseUrl.replace(/^http:\/\//, 'https://'),
          sourceUrl: r.photo.sourceUrl,
          checkedAt: r.photo.checkedAt,
        }
      : null,
    checkedAt: r.checkedAt,
  };
});

if (problems.length) {
  console.error(`build: ${problems.length} problemi\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
writeFileSync(OUT, JSON.stringify(places, null, 2) + '\n');
console.log(`build: ${places.length} luoghi, ${places.filter((p) => p.photo).length} con foto → ${OUT}`);
