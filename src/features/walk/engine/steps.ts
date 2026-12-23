// Le indicazioni di svolta di una tratta, ricavate dalla geometria del percorso.
import type { RoutePoint } from './route';
import type { Maneuver, Step } from './types';

/** Metri prima e dopo su cui si misura la direzione. */
const LOOK = 18;
/** Svolte più vicine di così diventano una sola (zig-zag di marciapiedi e attraversamenti). */
const CLUSTER = 25;
/** Sotto questo angolo si prosegue: nessuna indicazione. */
const MIN_TURN = 32;
/** Sulla stessa strada serve una piega più netta per parlare. */
const SAME_STREET_TURN = 50;
/** Una piega a ridosso della partenza o della tappa non è un'indicazione: lì si è già fermi. */
const EDGE = 15;
/** Metri su cui si sceglie la strada di partenza. */
const DEPART_M = 60;

export function cumulative(points: readonly { x: number; y: number }[]): number[] {
  const at = [0];
  for (let i = 1; i < points.length; i++) at.push(at[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
  return at;
}

function pointAt(points: RoutePoint[], at: number[], s: number): { x: number; y: number } {
  const last = points.length - 1;
  if (s <= 0) return points[0];
  if (s >= at[last]) return points[last];
  let lo = 0;
  let hi = last;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (at[mid] <= s) lo = mid;
    else hi = mid;
  }
  const t = (s - at[lo]) / (at[hi] - at[lo] || 1);
  return { x: points[lo].x + t * (points[hi].x - points[lo].x), y: points[lo].y + t * (points[hi].y - points[lo].y) };
}

/** Angolo di svolta in gradi fra l'arrivo su `from` e la partenza da `to`: positivo a sinistra. */
function turnAngle(points: RoutePoint[], at: number[], from: number, to: number): number {
  const total = at[at.length - 1];
  const a = pointAt(points, at, Math.max(0, at[from] - LOOK));
  const b = points[from];
  const c = points[to];
  const d = pointAt(points, at, Math.min(total, at[to] + LOOK));
  if ((at[from] < 1) || total - at[to] < 1) return 0;
  const angle = ((Math.atan2(d.y - c.y, d.x - c.x) - Math.atan2(b.y - a.y, b.x - a.x)) * 180) / Math.PI;
  return ((angle + 540) % 360) - 180;
}

function maneuverOf(angle: number): Maneuver {
  const side = angle > 0 ? 'left' : 'right';
  const size = Math.abs(angle);
  if (size < MIN_TURN) return 'straight';
  if (size < 60) return `slight-${side}`;
  if (size < 135) return side;
  return size < 168 ? `sharp-${side}` : 'uturn';
}

/** La strada con un nome che si incontra subito dopo (o prima) il punto `i`, entro `reach` metri. */
function streetAround(points: RoutePoint[], at: number[], i: number, reach: number, direction: 1 | -1): string | null {
  for (let k = direction === 1 ? i : i - 1; k >= 0 && k < points.length - 1; k += direction) {
    if (Math.abs(at[k] - at[i]) > reach) break;
    if (points[k].name) return points[k].name;
  }
  return null;
}

/** La strada che copre più metri nel primo tratto: il primo pezzetto è spesso l'angolo di un'altra. */
function departStreet(points: RoutePoint[], at: number[]): string | null {
  const metres = new Map<string, number>();
  let best: string | null = null;
  for (let i = 0; i < points.length - 1 && at[i] < DEPART_M; i++) {
    const name = points[i].name;
    if (!name) continue;
    const sum = (metres.get(name) ?? 0) + Math.min(at[i + 1], DEPART_M) - at[i];
    metres.set(name, sum);
    if (!best || sum > (metres.get(best) as number)) best = name;
  }
  return best;
}

/**
 * Le indicazioni di una tratta: una 'depart' e le svolte. `offset` sono i metri del percorso che
 * precedono la tratta. Senza un incrocio non c'è alternativa, quindi non c'è indicazione.
 */
export function legSteps(points: RoutePoint[], offset: number): Step[] {
  if (points.length < 2) return [];
  const at = cumulative(points);
  const total = at[at.length - 1];
  const steps: Step[] = [{ maneuver: 'depart', street: departStreet(points, at), lat: points[0].lat, lng: points[0].lng, atM: offset }];

  // Candidati: incroci, e vertici dove la strada piega.
  const candidates: number[] = [];
  for (let i = 1; i < points.length - 1; i++) {
    if (points[i].degree >= 3 || Math.abs(turnAngle(points, at, i, i)) >= MIN_TURN) candidates.push(i);
  }
  const bends = candidates.filter((i) => Math.abs(turnAngle(points, at, i, i)) >= 20);

  let c = 0;
  while (c < bends.length) {
    let end = c;
    while (end + 1 < bends.length && at[bends[end + 1]] - at[bends[end]] <= CLUSTER && at[bends[end + 1]] - at[bends[c]] <= 2 * CLUSTER) end++;
    const from = bends[c];
    const to = bends[end];
    c = end + 1;

    const angle = turnAngle(points, at, from, to);
    if (Math.abs(angle) < MIN_TURN) continue;
    // L'incrocio del gruppo (anche appena fuori dai vertici che piegano) è il punto della svolta.
    let junction = -1;
    let sharpest = -1;
    for (const i of candidates) {
      if (points[i].degree < 3 || at[i] < at[from] - 10 || at[i] > at[to] + 10) continue;
      const local = Math.abs(turnAngle(points, at, i, i));
      if (local > sharpest) {
        sharpest = local;
        junction = i;
      }
    }
    if (junction < 0 || at[junction] < EDGE || total - at[junction] < EDGE) continue;

    const before = streetAround(points, at, from, 30, -1);
    const after = streetAround(points, at, to, 35, 1);
    if (before && before === after && Math.abs(angle) < SAME_STREET_TURN) continue;
    steps.push({ maneuver: maneuverOf(angle), street: after, lat: points[junction].lat, lng: points[junction].lng, atM: offset + at[junction] });
  }
  return steps;
}
