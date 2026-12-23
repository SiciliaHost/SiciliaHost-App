// Dà ai marciapiedi senza nome il nome della strada che affiancano. Nel dubbio restano senza:
// un nome sbagliato è peggio di nessuno.

/** Strade di cui un marciapiede può prendere il nome, percorribili o no. */
const ROADS = new Set([
  'primary', 'primary_link', 'secondary', 'secondary_link', 'tertiary', 'tertiary_link', 'residential',
  'unclassified', 'living_street', 'pedestrian', 'service', 'road',
]);
const SAMPLE_M = 4;
const MAX_ANGLE = 25;
/** Sotto questa lunghezza il tratto prende il nome solo se continua una via che ha lo stesso. */
const SHORT_M = 20;
/** Svolta fra due segmenti oltre la quale il tratto si spezza: dietro l'angolo c'è un'altra via. */
const CORNER_DEG = 40;
/** Il tratto prende il nome se per questa quota della lunghezza la via è quella, entro questi metri. */
const MAX_DISTANCE = 15;
const MIN_SHARE = 0.75;
const CELL = 40;

// Metri per unità di coordinata (1e-5 gradi) alla latitudine di Palermo.
const X = 0.877;
const Y = 1.1099;

const bearing = (ax, ay, bx, by) => (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
/** Angolo fra due direzioni senza verso, da 0 a 90. */
const between = (a, b) => {
  const d = Math.abs(a - b) % 180;
  return Math.min(d, 180 - d);
};

export function sidewalkName(tags) {
  return (tags['is_sidepath:of:name'] ?? tags['street:name'] ?? '').trim();
}

/**
 * Solo i way dichiarati marciapiede: un footway generico può essere il vialetto di un giardino, e
 * attraversamenti, raccordi e isole hanno un altro valore di `footway`.
 */
export function isSidewalk(tags) {
  if (tags.highway !== 'footway' || tags.footway !== 'sidewalk' || (tags.name ?? '').trim()) return false;
  return tags.tunnel === undefined && tags.indoor !== 'yes' && tags.area !== 'yes';
}

function roadIndex(ways, coords) {
  const grid = new Map();
  for (const way of ways) {
    const tags = way.tags ?? {};
    const name = (tags.name ?? '').trim();
    if (!name || !ROADS.has(tags.highway) || tags.tunnel === 'yes' || tags.indoor === 'yes') continue;
    for (let i = 1; i < way.nodes.length; i++) {
      const a = coords.get(way.nodes[i - 1]);
      const b = coords.get(way.nodes[i]);
      if (!a || !b) continue;
      const road = { ax: a[1] * X, ay: a[0] * Y, bx: b[1] * X, by: b[0] * Y, name, layer: tags.layer ?? '0' };
      road.bearing = bearing(road.ax, road.ay, road.bx, road.by);
      for (let cx = Math.floor(Math.min(road.ax, road.bx) / CELL); cx <= Math.floor(Math.max(road.ax, road.bx) / CELL); cx++) {
        for (let cy = Math.floor(Math.min(road.ay, road.by) / CELL); cy <= Math.floor(Math.max(road.ay, road.by) / CELL); cy++) {
          const key = `${cx}:${cy}`;
          if (!grid.has(key)) grid.set(key, []);
          grid.get(key).push(road);
        }
      }
    }
  }
  return (px, py, layer, reach) => {
    let best = null;
    let distance = reach;
    for (let cx = Math.floor((px - reach) / CELL); cx <= Math.floor((px + reach) / CELL); cx++) {
      for (let cy = Math.floor((py - reach) / CELL); cy <= Math.floor((py + reach) / CELL); cy++) {
        for (const road of grid.get(`${cx}:${cy}`) ?? []) {
          if (road.layer !== layer) continue;
          const dx = road.bx - road.ax;
          const dy = road.by - road.ay;
          const t = Math.min(1, Math.max(0, ((px - road.ax) * dx + (py - road.ay) * dy) / (dx * dx + dy * dy || 1)));
          const d = Math.hypot(px - road.ax - t * dx, py - road.ay - t * dy);
          if (d <= distance) {
            distance = d;
            best = road;
          }
        }
      }
    }
    return best;
  };
}

/** I tratti continui di marciapiede: fra due bivi, spezzati agli angoli. */
function runsOf(segments, incident, coords) {
  const heading = (segment, from) => {
    const to = segment.a === from ? segment.b : segment.a;
    return bearing(coords.get(from)[1] * X, coords.get(from)[0] * Y, coords.get(to)[1] * X, coords.get(to)[0] * Y);
  };
  const seen = new Set();
  const runs = [];
  for (const first of segments) {
    if (!first.sidewalk || seen.has(first)) continue;
    seen.add(first);
    const nodes = [first.a, first.b];
    const parts = [first];
    for (const side of [1, 0]) {
      let segment = first;
      for (;;) {
        const node = side ? nodes[nodes.length - 1] : nodes[0];
        const list = incident.get(node);
        if (list.length !== 2) break;
        const next = list[0] === segment ? list[1] : list[0];
        if (!next.sidewalk || next.layer !== segment.layer || seen.has(next)) break;
        const previous = segment.a === node ? segment.b : segment.a;
        const turn = Math.abs(((heading(next, node) - heading(segment, previous) + 540) % 360) - 180);
        if (turn > CORNER_DEG) break;
        seen.add(next);
        parts.push(next);
        const other = next.a === node ? next.b : next.a;
        if (side) nodes.push(other);
        else nodes.unshift(other);
        segment = next;
      }
    }
    runs.push({ nodes, parts, layer: first.layer });
  }
  return runs;
}

/** La via che il tratto affianca per la maggior parte della sua lunghezza, o ''. */
function match(run, coords, nearest) {
  const votes = new Map();
  let samples = 0;
  let length = 0;
  for (let i = 1; i < run.nodes.length; i++) {
    const a = coords.get(run.nodes[i - 1]);
    const b = coords.get(run.nodes[i]);
    const [ax, ay, bx, by] = [a[1] * X, a[0] * Y, b[1] * X, b[0] * Y];
    const piece = Math.hypot(bx - ax, by - ay);
    length += piece;
    const count = Math.max(1, Math.round(piece / SAMPLE_M));
    const direction = bearing(ax, ay, bx, by);
    for (let k = 0; k < count; k++) {
      const t = (k + 0.5) / count;
      const road = nearest(ax + t * (bx - ax), ay + t * (by - ay), run.layer, MAX_DISTANCE);
      // Ogni campione pesa per i metri che rappresenta.
      samples += piece / count;
      if (road && between(direction, road.bearing) <= MAX_ANGLE) votes.set(road.name, (votes.get(road.name) ?? 0) + piece / count);
    }
  }
  const [name, share] = [...votes].sort((x, y) => y[1] - x[1])[0] ?? ['', 0];
  return { name: share >= MIN_SHARE * samples ? name : '', length };
}

/**
 * Assegna `name` ai segmenti di marciapiede e restituisce i tratti nominati.
 * `segments` hanno `a`, `b`, `name`, `sidewalk`, `layer`.
 */
export function nameSidewalks(segments, incident, coords, ways) {
  const nearest = roadIndex(ways, coords);
  const named = [];
  const short = [];
  const give = (run, name) => {
    for (const part of run.parts) {
      part.name = name;
      part.given = true;
    }
    named.push({ name, nodes: run.nodes });
  };
  for (const run of runsOf(segments, incident, coords)) {
    const { name, length } = match(run, coords, nearest);
    if (!name) continue;
    if (length >= SHORT_M) give(run, name);
    else short.push({ run, name });
  }
  // I pezzetti (fra un passo carraio e l'altro) solo se toccano la stessa via.
  let waiting = short;
  for (let changed = true; changed; ) {
    changed = false;
    waiting = waiting.filter(({ run, name }) => {
      const touches = [run.nodes[0], run.nodes[run.nodes.length - 1]].some((node) => incident.get(node).some((s) => s.name === name));
      if (touches) {
        give(run, name);
        changed = true;
      }
      return !touches;
    });
  }
  return named;
}
