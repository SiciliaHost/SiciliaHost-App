// Costruisce il grafo pedonale incluso nell'app a partire da OpenStreetMap (licenza ODbL).
// Uso: node tools/walk-graph/build.mjs            (riusa la risposta salvata in .cache/)
//      node tools/walk-graph/build.mjs --refresh  (la riscarica da Overpass)
// Il formato del file prodotto è descritto in src/features/walk/engine/README.md.
import { Buffer } from 'node:buffer';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { isSidewalk, nameSidewalks, sidewalkName } from './sidewalks.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const CACHE = path.join(here, '.cache', 'overpass.json');
const OUT = path.join(here, '..', '..', 'src', 'features', 'walk', 'engine', 'walkGraph.data.json');
const BBOX = [38.05, 13.26, 38.23, 13.42]; // sud, ovest, nord, est
const QUERY = `[out:json][timeout:180];
way["highway"]["highway"!~"^(motorway|motorway_link|trunk|trunk_link|construction|proposed|raceway)$"](${BBOX.join(',')});
(._;>;);
out body qt;`;

const FLAG_STEPS = 1;
const FLAG_BUSY = 2;
const FLAG_CROSSING = 4;
const FOOT_OK = new Set(['yes', 'designated', 'permissive']);
const BIG_ROADS = new Set(['primary', 'primary_link', 'secondary', 'secondary_link', 'tertiary', 'tertiary_link']);
const SIDEWALK_KEYS = ['sidewalk', 'sidewalk:both', 'sidewalk:left', 'sidewalk:right'];

async function download() {
  if (existsSync(CACHE) && !process.argv.includes('--refresh')) return JSON.parse(readFileSync(CACHE, 'utf8'));
  const response = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: { 'User-Agent': 'CityGuideDataBuilder/1.0', 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ data: QUERY }),
  });
  if (!response.ok) throw new Error(`Overpass ha risposto ${response.status}`);
  const text = await response.text();
  const json = JSON.parse(text);
  // Overpass segnala i timeout dentro una risposta 200: una risposta a metà non va salvata.
  if (json.remark) throw new Error(`Overpass: ${json.remark}`);
  mkdirSync(path.dirname(CACHE), { recursive: true });
  writeFileSync(CACHE, text);
  return json;
}

function walkable(tags) {
  const highway = tags.highway;
  if (!highway || ['abandoned', 'razed', 'bus_guideway'].includes(highway)) return false;
  if (tags.foot === 'no' || tags.foot === 'private') return false;
  if ((tags.access === 'private' || tags.access === 'no') && !FOOT_OK.has(tags.foot)) return false;
  return true;
}

function flagsOf(tags) {
  let flags = 0;
  if (tags.highway === 'steps') flags |= FLAG_STEPS;
  if (BIG_ROADS.has(tags.highway) && !SIDEWALK_KEYS.some((key) => ['both', 'left', 'right', 'yes', 'separate'].includes(tags[key]))) flags |= FLAG_BUSY;
  if (tags.footway === 'crossing' || tags.highway === 'crossing') flags |= FLAG_CROSSING;
  return flags;
}

const quantize = (degrees) => Math.round(degrees * 1e5);

function build(osm) {
  const coords = new Map();
  const ways = [];
  for (const element of osm.elements) {
    if (element.type === 'node') coords.set(element.id, [quantize(element.lat), quantize(element.lon)]);
    else if (element.type === 'way' && walkable(element.tags ?? {})) ways.push(element);
  }
  ways.sort((a, b) => a.id - b.id);

  // Un segmento per coppia di nodi, anche se disegnato due volte.
  const segments = new Map();
  for (const way of ways) {
    const tags = way.tags;
    const name = (tags.name ?? '').trim();
    const flags = flagsOf(tags);
    for (let i = 1; i < way.nodes.length; i++) {
      const a = way.nodes[i - 1];
      const b = way.nodes[i];
      if (a === b || !coords.has(a) || !coords.has(b)) continue;
      const key = a < b ? `${a}:${b}` : `${b}:${a}`;
      if (segments.has(key)) continue;
      // Il nome dichiarato nei tag vale più della geometria.
      const sidewalk = isSidewalk(tags);
      const declared = sidewalk ? sidewalkName(tags) : '';
      segments.set(key, { a, b, name: declared || name, flags, sidewalk: sidewalk && !declared, layer: tags.layer ?? '0', given: !!declared, used: false });
    }
  }

  const incident = new Map();
  for (const segment of segments.values()) {
    for (const node of [segment.a, segment.b]) {
      if (!incident.has(node)) incident.set(node, []);
      incident.get(node).push(segment);
    }
  }
  const sidewalks = nameSidewalks([...segments.values()], incident, coords, osm.elements.filter((e) => e.type === 'way'));
  const isNode = (id) => {
    const list = incident.get(id);
    return list.length !== 2 || list[0].name !== list[1].name || list[0].flags !== list[1].flags;
  };

  // Le catene fra due nodi veri diventano un arco solo, con la forma come punti intermedi.
  const edges = [];
  for (const start of [...incident.keys()].filter(isNode).sort((a, b) => a - b)) {
    for (const first of incident.get(start)) {
      if (first.used) continue;
      const chain = [start];
      let node = start;
      let segment = first;
      for (;;) {
        segment.used = true;
        node = segment.a === node ? segment.b : segment.a;
        chain.push(node);
        if (isNode(node)) break;
        const next = incident.get(node).find((s) => !s.used);
        if (!next) break;
        segment = next;
      }
      edges.push({ from: start, to: node, chain, name: first.name, flags: first.flags, given: !!first.given });
    }
  }

  // Solo la componente connessa più grande: le altre non sono raggiungibili a piedi dalla città.
  const parent = new Map();
  const find = (id) => {
    let root = id;
    while (parent.has(root)) root = parent.get(root);
    while (id !== root) {
      const next = parent.get(id);
      parent.set(id, root);
      id = next;
    }
    return root;
  };
  for (const edge of edges) {
    const a = find(edge.from);
    const b = find(edge.to);
    if (a !== b) parent.set(a, b);
  }
  const components = new Map();
  for (const edge of edges) {
    const root = find(edge.from);
    if (!components.has(root)) components.set(root, []);
    components.get(root).push(edge);
  }
  const sorted = [...components.values()].sort((a, b) => b.length - a.length);
  const kept = sorted[0];
  const dropped = sorted.slice(1);
  console.log(`componenti: ${sorted.length}, tengo ${kept.length} archi, scarto ${dropped.reduce((n, c) => n + c.length, 0)}`);
  for (const component of dropped.slice(0, 5)) {
    const [lat, lng] = coords.get(component[0].from);
    console.log(`  scartata: ${component.length} archi presso ${lat / 1e5},${lng / 1e5} ${component.find((e) => e.name)?.name ?? ''}`);
  }
  const given = kept.filter((e) => e.given);
  const meters = (chain) => chain.slice(1).reduce((sum, id, i) => {
    const a = coords.get(chain[i]);
    const b = coords.get(id);
    return sum + Math.hypot((b[1] - a[1]) * 0.877, (b[0] - a[0]) * 1.1099);
  }, 0);
  const unnamed = kept.filter((e) => !e.name);
  const km = (list) => (list.reduce((sum, e) => sum + meters(e.chain), 0) / 1000).toFixed(1);
  console.log(`marciapiedi con nome: ${given.length} archi, ${km(given)} km; restano senza nome ${unnamed.length} archi, ${km(unnamed)} km`);
  return { coords, edges: kept, ways: ways.length, sidewalks };
}

function encode({ coords, edges }) {
  const ids = [...new Set(edges.flatMap((e) => [e.from, e.to]))];
  ids.sort((a, b) => coords.get(a)[0] - coords.get(b)[0] || coords.get(a)[1] - coords.get(b)[1] || a - b);
  const index = new Map(ids.map((id, i) => [id, i]));
  const names = [...new Set(edges.map((e) => e.name).filter(Boolean))].sort();
  const nameIndex = new Map(names.map((name, i) => [name, i + 1]));
  const list = edges.map((edge) => {
    const forward = index.get(edge.from) <= index.get(edge.to);
    const chain = forward ? edge.chain : [...edge.chain].reverse();
    return { a: index.get(chain[0]), b: index.get(chain[chain.length - 1]), chain, name: nameIndex.get(edge.name) ?? 0, flags: edge.flags };
  });
  list.sort((x, y) => x.a - y.a || x.b - y.b || x.chain.length - y.chain.length || x.name - y.name);

  const bytes = [];
  const unsigned = (value) => {
    while (value >= 0x80) {
      bytes.push((value & 0x7f) | 0x80);
      value >>>= 7;
    }
    bytes.push(value);
  };
  const signed = (value) => unsigned(value >= 0 ? value * 2 : -value * 2 - 1);

  const points = list.reduce((sum, e) => sum + e.chain.length, 0);
  unsigned(ids.length);
  unsigned(list.length);
  unsigned(points);
  let previous = [quantize(BBOX[0]), quantize(BBOX[1])];
  for (const id of ids) {
    const at = coords.get(id);
    signed(at[0] - previous[0]);
    signed(at[1] - previous[1]);
    previous = at;
  }
  let lastA = 0;
  for (const edge of list) {
    unsigned(edge.a - lastA);
    lastA = edge.a;
    signed(edge.b - edge.a);
    unsigned(edge.flags);
    unsigned(edge.name);
    unsigned(edge.chain.length - 2);
    let from = coords.get(edge.chain[0]);
    for (const id of edge.chain.slice(1, -1)) {
      const at = coords.get(id);
      signed(at[0] - from[0]);
      signed(at[1] - from[1]);
      from = at;
    }
  }
  return { names, data: Buffer.from(bytes).toString('base64'), nodes: ids.length, edges: list.length, points };
}

const osm = await download();
const graph = build(osm);
const out = encode(graph);
// `--report <file>`: i tratti di marciapiede nominati, per controllarli a campione.
const report = process.argv.indexOf('--report');
if (report > 0) {
  const at = (id) => graph.coords.get(id).map((v) => v / 1e5);
  writeFileSync(process.argv[report + 1], JSON.stringify(graph.sidewalks.map((run) => ({ name: run.name, points: run.nodes.map(at) }))));
}
const json = JSON.stringify({
  version: 1,
  attribution: '© OpenStreetMap contributors',
  license: 'ODbL 1.0',
  osmDate: osm.osm3s.timestamp_osm_base,
  bbox: BBOX,
  names: out.names,
  data: out.data,
});
writeFileSync(OUT, json + '\n');
console.log(`way percorribili: ${graph.ways}; nodi ${out.nodes}, archi ${out.edges}, punti ${out.points}, nomi ${out.names.length}`);
console.log(`dati OSM del ${osm.osm3s.timestamp_osm_base}; file ${(Buffer.byteLength(json) / 1024).toFixed(0)} KB`);
