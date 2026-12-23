// Risolve ogni luogo del seed su Wikipedia, Wikidata e Commons e scrive `resolved.json`
// (coordinate P625, voce di Wikipedia, foto con licenza VERIFICATA). Rete richiesta; si rilancia
// solo per aggiornare i dati: `node tools/guide-catalog/resolve.mjs [id…]`.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { api, fileInfo, usable } from './commons.mjs';
import { OUTSIDE_SEED, SEED } from './seed.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, 'resolved.json');
const only = process.argv.slice(2);
const today = new Date().toISOString().slice(0, 10);
const WD = 'https://www.wikidata.org/w/api.php';
const IT = 'https://it.wikipedia.org/w/api.php';
const BAD_NAME = /(map|mappa|plan|pianta|logo|stemma|coat|diagram|flag|bandiera|locator|panoramica?\s*di\s*palermo\s*mappa|svg|statistic)/i;

const previous = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {};
const result = { ...previous };

const rate = async (titlesList) => {
  const infos = await fileInfo(titlesList, [960]);
  return titlesList.map((t) => infos.get(t) ?? [...infos.values()].find((i) => i.title === t.replace(/_/g, ' '))).filter(Boolean);
};

// Fase 1: Wikipedia + Wikidata (leggere), tutti i luoghi.
async function facts(place) {
  const titles = [place.wikiAlt, place.wiki].filter(Boolean);
  let page = null;
  for (const title of titles) {
    const res = await api({ action: 'query', titles: title, prop: 'pageprops|extracts', ppprop: 'wikibase_item|disambiguation', exintro: '1', explaintext: '1', exsentences: '3', redirects: '1' }, IT);
    const found = res.query?.pages?.[0];
    if (found && !found.missing && !found.pageprops?.disambiguation) {
      page = found;
      break;
    }
  }
  if (!page?.pageprops?.wikibase_item) return { id: place.id, error: `voce non trovata: ${titles.join(' / ')}` };
  const qid = page.pageprops.wikibase_item;
  const ent = (await api({ action: 'wbgetentities', ids: qid, props: 'claims|labels|descriptions', languages: 'it|en' }, WD)).entities[qid];
  const claims = ent.claims ?? {};
  const coord = claims.P625?.[0]?.mainsnak?.datavalue?.value;
  const site = claims.P856?.[0]?.mainsnak?.datavalue?.value;
  return {
    id: place.id,
    qid,
    label: ent.labels?.it?.value ?? ent.labels?.en?.value ?? '',
    description: ent.descriptions?.it?.value ?? ent.descriptions?.en?.value ?? '',
    wikipedia: `https://it.wikipedia.org/wiki/${encodeURIComponent(page.title.replace(/ /g, '_'))}`,
    wikidata: `https://www.wikidata.org/wiki/${qid}`,
    coordinates: coord ? { lat: Number(coord.latitude.toFixed(5)), lng: Number(coord.longitude.toFixed(5)) } : null,
    inception: claims.P571?.[0]?.mainsnak?.datavalue?.value?.time ?? null,
    officialUrl: typeof site === 'string' && /^https:\/\//.test(site) ? site : null,
    extract: page.extract ?? '',
    commonsCategory: claims.P373?.[0]?.mainsnak?.datavalue?.value ?? null,
    p18: (claims.P18 ?? []).sort((a, b) => (b.rank === 'preferred') - (a.rank === 'preferred')).map((c) => `File:${c.mainsnak.datavalue.value}`),
    checkedAt: today,
  };
}

const photoOf = (chosen, source) =>
  chosen && {
    file: chosen.title.replace(/^File:/, ''),
    source,
    thumbUrl: chosen.thumbs[960]?.replace(/\/960px-/, '/500px-') ?? null,
    url: chosen.thumbs[960],
    width: chosen.width,
    height: chosen.height,
    author: chosen.author,
    license: chosen.licenseName,
    licenseKind: chosen.licenseKind,
    licenseUrl: chosen.licenseUrl,
    sourceUrl: chosen.descriptionUrl,
    checkedAt: today,
  };

const todo = [...SEED, ...OUTSIDE_SEED].filter((place) => !only.length || only.includes(place.id));
for (const place of todo) {
  if (result[place.id]?.qid && result[place.id].p18 && !only.length) continue;
  try {
    const r = await facts(place);
    const { error: _stale, ...kept } = result[place.id] ?? {};
    result[place.id] = { ...kept, ...r };
    console.log(`${r.error ? 'ERR' : 'ok '} ${place.id.padEnd(26)} ${r.qid ?? ''} ${r.coordinates ? `${r.coordinates.lat},${r.coordinates.lng}` : 'no-coord'} p18=${r.p18?.length ?? 0} ${r.error ?? ''}`);
  } catch (error) {
    console.log(`ERR ${place.id}: ${error.message}`);
  }
  writeFileSync(OUT, JSON.stringify(result, null, 2) + '\n');
}

// Fase 2: le foto di Wikidata di tutti i luoghi, in lotti (poche richieste a Commons).
const allP18 = [...new Set(todo.flatMap((p) => result[p.id]?.p18 ?? []))];
const infoByTitle = new Map((await rate(allP18)).map((i) => [i.title, i]));
for (const place of todo) {
  const r = result[place.id];
  if (!r || r.error) continue;
  const infos = r.p18.map((t) => infoByTitle.get(t.replace(/_/g, ' '))).filter(Boolean);
  const chosen = infos.find((i) => usable(i) && !BAD_NAME.test(i.title)) ?? null;
  if (chosen || !r.photo) r.photo = photoOf(chosen, 'wikidata');
  r.photoRejected = infos.filter((i) => i !== chosen && !usable(i)).map((i) => `${i.title} [${i.licenseName || '?'}]`).slice(0, 4);
}
writeFileSync(OUT, JSON.stringify(result, null, 2) + '\n');

// Fase 3: chi non ha una foto usabile prova la categoria di Commons (la foto più grande fra quelle accettate).
for (const place of todo) {
  const r = result[place.id];
  if (!r || r.error || r.photo || !r.commonsCategory) continue;
  const members = await api({ action: 'query', list: 'categorymembers', cmtitle: `Category:${r.commonsCategory}`, cmtype: 'file', cmlimit: '40' });
  const names = (members.query?.categorymembers ?? []).map((m) => m.title).filter((t) => !BAD_NAME.test(t));
  if (!names.length) continue;
  const infos = await rate(names);
  const ok = infos.filter((i) => usable(i)).sort((a, b) => b.width * b.height - a.width * a.height);
  r.photo = photoOf(ok[0], 'category');
  console.log(`cat ${place.id.padEnd(26)} ${r.photo ? `[${r.photo.licenseKind}] ${r.photo.file.slice(0, 50)}` : 'NESSUNA FOTO'}`);
  writeFileSync(OUT, JSON.stringify(result, null, 2) + '\n');
}
console.log(`fatto: ${Object.values(result).filter((r) => r.photo).length}/${Object.keys(result).length} con foto`);
