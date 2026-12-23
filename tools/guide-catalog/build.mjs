// Compone i tre file generati: elenco curato (`seed.mjs`) + dati risolti da Wikidata/Commons
// (`resolved.json`) + testi in quattro lingue (`texts.mjs`, `dish-texts.mjs`) + foto scelte (`picks.mjs`,
// `gallery.json`) → `catalog/catalog.generated.json`, `catalog/outside.generated.json`,
// `worlds/cibo/dishes.generated.json`. Nessuna rete: `node tools/guide-catalog/build.mjs`.
// Si ferma se manca qualcosa (coordinate, testo, licenza).
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { DISH_SUMMARIES } from './dish-texts.mjs';
import { DISH_SOURCES } from './dishes.mjs';
import { COVERS, DISH_PHOTOS, GALLERY } from './picks.mjs';
import { OUTSIDE_SEED, SEED } from './seed.mjs';
import { SUMMARIES } from './texts.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const resolved = JSON.parse(readFileSync(join(HERE, 'resolved.json'), 'utf8'));
const gallery = JSON.parse(readFileSync(join(HERE, 'gallery.json'), 'utf8'));
const GUIDE = join(HERE, '..', '..', 'src', 'features', 'guide');
/** Giorno in cui sono state lette le voci dei piatti. */
const DISHES_VERIFIED_AT = '2026-12-23';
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

/** Il solo nome dell'autore: Commons ci mescola note, contatti e frasi di servizio. */
function authorName(raw) {
  return raw
    .replace(/^No machine-readable author provided\. (.+?)(?:~commonswiki)? assumed.*$/s, '$1')
    .replace(/^This Photo was taken by ([^.]+)\..*$/s, '$1')
    .replace(/^uploader was /, '')
    .replace(/\bUser:/g, '')
    .replace(/\s*\(talk\)/g, '')
    .replace(/\s*\([^()]*\(at\)[^()]*(?:\(dot\)[^()]*)*\)/g, '')
    .trim();
}

function photoRecord(photo) {
  return {
    file: photo.file,
    ...thumbs(photo),
    width: photo.width,
    height: photo.height,
    author: authorName(photo.author),
    license: photo.license,
    licenseKind: photo.licenseKind,
    licenseUrl: photo.licenseUrl.replace(/^http:\/\//, 'https://'),
    sourceUrl: photo.sourceUrl,
    checkedAt: photo.checkedAt,
  };
}

const picked = (id, file) => {
  if (!gallery[file]) {
    problems.push(`${id}: «${file}» assente da gallery.json (lanciare gallery.mjs)`);
    return null;
  }
  return photoRecord(gallery[file]);
};

function compose(seed) {
  const r = resolved[seed.id];
  if (!r || r.error) {
    problems.push(`${seed.id}: non risolto (${r?.error ?? 'assente'})`);
    return null;
  }
  const summary = SUMMARIES[seed.id];
  if (!summary || LANGS.some((l) => !summary[l]?.trim())) problems.push(`${seed.id}: testo mancante in una lingua`);
  const coordinates = seed.coordinates ?? r.coordinates;
  if (!coordinates) problems.push(`${seed.id}: senza coordinate`);
  const officialUrl = seed.officialUrl ?? (seed.noOfficialUrl ? null : r.officialUrl);
  const cover = COVERS[seed.id] ? picked(seed.id, COVERS[seed.id]) : r.photo && !seed.noPhoto ? photoRecord(r.photo) : null;
  const more = (GALLERY[seed.id] ?? []).filter((f) => f !== cover?.file).map((f) => picked(seed.id, f));
  if (more.length > 5) problems.push(`${seed.id}: più di 5 foto in galleria`);
  return {
    id: seed.id,
    name: seed.name,
    category: seed.category,
    zone: seed.zone,
    tags: seed.tags,
    visitMinutes: seed.visit,
    ...(seed.ref ? { ref: seed.ref } : {}),
    coordinates,
    coordinatesSource: seed.coordinatesSource ?? r.wikidata,
    wikipedia: r.wikipedia,
    wikidata: r.wikidata,
    ...(officialUrl ? { officialUrl } : {}),
    summary,
    photo: cover,
    ...(more.length ? { gallery: more } : {}),
    checkedAt: r.checkedAt,
  };
}

const places = SEED.map(compose);
const outside = OUTSIDE_SEED.map(compose);
const dishes = Object.fromEntries(
  DISH_SOURCES.map(({ id, wiki }) => {
    const summary = DISH_SUMMARIES[id];
    if (!summary || LANGS.some((l) => !summary[l]?.trim())) problems.push(`${id}: testo mancante in una lingua`);
    const photos = (DISH_PHOTOS[id] ?? []).map((f) => picked(id, f));
    if (photos.length > 4) problems.push(`${id}: al massimo 4 foto`);
    return [id, { summary, photos, source: `https://it.wikipedia.org/wiki/${encodeURIComponent(wiki.replace(/ /g, '_'))}`, verifiedAt: DISHES_VERIFIED_AT }];
  }),
);

if (problems.length) {
  console.error(`build: ${problems.length} problemi\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
const write = (path, data) => writeFileSync(join(GUIDE, ...path), JSON.stringify(data, null, 2) + '\n');
write(['catalog', 'catalog.generated.json'], places);
write(['catalog', 'outside.generated.json'], outside);
write(['worlds', 'cibo', 'dishes.generated.json'], dishes);
for (const [label, list] of [['luoghi', places], ['fuori città', outside]]) {
  console.log(`build: ${list.length} ${label}, ${list.filter((p) => p.photo).length} con copertina, ${list.filter((p) => p.gallery).length} con galleria`);
}
