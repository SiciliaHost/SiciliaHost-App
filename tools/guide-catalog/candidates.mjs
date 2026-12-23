// Cerca le foto candidate alla galleria (categoria di Commons P373, immagini della voce di Wikipedia, P18),
// tiene solo quelle con licenza ammessa e scrive l'elenco in una cartella FUORI dal repo, da guardare.
// `node tools/guide-catalog/candidates.mjs <cartella> [id…]` — riprende da dove si era fermato.
// Le scelte, fatte guardando le foto, stanno in `picks.mjs`.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { api, classifyLicense, stripHtml } from './commons.mjs';
import { DISH_SOURCES } from './dishes.mjs';
import { OUTSIDE_SEED, SEED } from './seed.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const IT = 'https://it.wikipedia.org/w/api.php';
const WD = 'https://www.wikidata.org/w/api.php';
/** Nomi di file che di rado sono foto del luogo: mappe, stemmi, piante, documenti, stampe, cartoline. */
export const NOT_A_PHOTO = /(map\b|mappa|cartina|\bplan\b|planimetr|pianta|logo|stemma|coat[ _]of|flag|bandiera|gonfalone|locator|location|diagram|stamp|francobollo|cartolina|postcard|incisione|engraving|disegno|drawing|litograf|manoscritt|document|ritratto|portrait|\.(svg|tiff?|gif|png|pdf|ogg|ogv|webm)$)/i;

const [outDir, ...only] = process.argv.slice(2);
if (!outDir) throw new Error('serve la cartella di lavoro');
const out = join(outDir, 'candidates.json');
const resolved = JSON.parse(readFileSync(join(HERE, 'resolved.json'), 'utf8'));
const done = existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')) : {};

/** `n` elementi presi a passo regolare: scatti consecutivi della stessa serie sono quasi uguali. */
const spread = (list, n) => (list.length <= n ? list : Array.from({ length: n }, (_, i) => list[Math.floor((i * list.length) / n)]));

/** Una sola richiesta per categoria o per voce (le richieste anonime sono limitate): file e licenze insieme. */
async function listed(params, base) {
  const pages = (await api({ action: 'query', prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiurlwidth: '500', ...params }, base)).query?.pages ?? [];
  return pages.flatMap((page) => {
    const info = page.imageinfo?.[0];
    if (!info) return [];
    const meta = info.extmetadata ?? {};
    const licenseKind = classifyLicense(meta.LicenseShortName?.value, meta.License?.value).kind;
    const author = stripHtml(meta.Artist?.value) || stripHtml(meta.Credit?.value);
    if (!licenseKind || String(meta.NonFree?.value ?? '').toLowerCase() === 'true') return [];
    if ((licenseKind === 'by' || licenseKind === 'by-sa') && (!author || !meta.LicenseUrl?.value)) return [];
    if (info.mime !== 'image/jpeg' || Math.max(info.width, info.height) < 1000) return [];
    // Sulla Wikipedia italiana i file di Commons si chiamano «File:…»: stessi nomi.
    return [{ file: page.title.replace(/^File:/, ''), thumb: info.thumburl, w: info.width, h: info.height }];
  });
}

const categoryFiles = (category) => listed({ generator: 'categorymembers', gcmtitle: `Category:${category}`, gcmtype: 'file', gcmlimit: '50' });

async function dishFacts(dish) {
  const page = (await api({ action: 'query', titles: dish.wiki, prop: 'pageprops', redirects: '1' }, IT)).query.pages[0];
  const qid = page.pageprops?.wikibase_item;
  const claims = qid ? (await api({ action: 'wbgetentities', ids: qid, props: 'claims' }, WD)).entities[qid].claims ?? {} : {};
  return {
    wiki: page.title,
    categories: [...new Set([claims.P373?.[0]?.mainsnak?.datavalue?.value, ...(dish.categories ?? [])].filter(Boolean))],
    p18: (claims.P18 ?? []).map((c) => `File:${c.mainsnak.datavalue.value}`),
  };
}

const placeFacts = (seed) => {
  const r = resolved[seed.id];
  return { wiki: decodeURIComponent(r.wikipedia.split('/wiki/')[1]), categories: [r.commonsCategory, ...(seed.categories ?? [])].filter(Boolean), p18: r.p18 ?? [], cover: r.photo?.file, noPhoto: seed.noPhoto };
};

const items = [...SEED, ...OUTSIDE_SEED].map((s) => ({ key: s.id, seed: s })).concat(DISH_SOURCES.map((d) => ({ key: `dish:${d.id}`, dish: d })));

for (const item of items.filter((i) => (only.length ? only.includes(i.key) : !done[i.key]))) {
  // Le catacombe: nessuna immagine di resti umani; si guardano solo se serve (vedi `picks.mjs`).
  const facts = item.dish ? await dishFacts(item.dish) : placeFacts(item.seed);
  const article = await listed({ generator: 'images', titles: facts.wiki, gimlimit: '40', redirects: '1' }, IT);
  const fromCategory = [];
  for (const category of facts.categories) fromCategory.push(...(await categoryFiles(category)));
  // Pochi file nella categoria: si guardano anche le prime sottocategorie.
  if (facts.categories.length && fromCategory.length < 6) {
    const subs = (await api({ action: 'query', list: 'categorymembers', cmtitle: `Category:${facts.categories[0]}`, cmtype: 'subcat', cmlimit: '4' })).query?.categorymembers ?? [];
    for (const sub of subs) fromCategory.push(...(await categoryFiles(sub.title.replace(/^Category:/, ''))));
  }
  const seen = new Set([facts.cover]);
  const clean = (list) => list.filter((f) => !NOT_A_PHOTO.test(f.file) && !seen.has(f.file) && seen.add(f.file));
  const first = clean(article).slice(0, 6).map((f) => ({ ...f, from: 'article' }));
  const rest = spread(clean(fromCategory), 14 - first.length).map((f) => ({ ...f, from: 'category' }));
  done[item.key] = { cover: facts.cover ?? null, total: fromCategory.length, files: [...first, ...rest] };
  console.log(`${item.key.padEnd(30)} candidate ${String(done[item.key].files.length).padStart(2)} (categoria: ${fromCategory.length})`);
  writeFileSync(out, JSON.stringify(done, null, 1));
}
console.log(`fatto: ${Object.keys(done).length}/${items.length}`);
