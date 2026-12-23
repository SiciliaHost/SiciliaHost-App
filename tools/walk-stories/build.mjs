// Ricompone `src/features/walk/stories/stories.json` e `tools/walk-stories/notes.json` dalle parti in
// `parts/`. Ogni voce: id, nome, lat, lng, raggio, placeId (o null), fonte, punto della fonte, testi.
// Uso: node tools/walk-stories/build.mjs
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const VERIFIED_AT = '2026-12-23';
const wiki = (title) => `https://it.wikipedia.org/wiki/${encodeURI(title.replace(/ /g, '_'))}`;

const stories = [];
const notes = {};
for (const file of readdirSync(`${here}parts`).sort()) {
  for (const s of JSON.parse(readFileSync(`${here}parts/${file}`, 'utf8'))) {
    const [id, name, lat, lng, radiusM, placeId, src, note, it, en, fr, pl] = s;
    const source = src.startsWith('https://') ? src : wiki(src);
    stories.push({ id, name, lat, lng, radiusM, ...(placeId ? { placeId } : {}), text: { it, en, fr, pl }, source, verifiedAt: VERIFIED_AT });
    notes[id] = note;
  }
}
writeFileSync(`${here}../../src/features/walk/stories/stories.json`, `${JSON.stringify(stories, null, 2)}\n`);
writeFileSync(`${here}notes.json`, `${JSON.stringify(notes, null, 2)}\n`);
console.log(`${stories.length} storie`);
