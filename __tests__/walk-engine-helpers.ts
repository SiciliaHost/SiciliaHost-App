// Camminatore simulato per le prove del motore: rumore da seme fisso, nessun orologio di sistema.
import { ALL_PLACES } from '@/features/guide/catalog/data';
import { advance, isInWalkArea, planWalk, startWalk, type Fix, type GuideEvent, type WalkPlan, type WalkState, type WalkStop } from '@/features/walk/engine';
import { metersBetween } from '@/features/walk/engine/projection';

export const PLACES = ALL_PLACES.filter((p) => isInWalkArea(p.coordinates));

export function stop(id: string): WalkStop {
  const place = PLACES.find((p) => p.id === id);
  if (!place) throw new Error(`luogo sconosciuto: ${id}`);
  return { id, name: place.name, lat: place.coordinates.lat, lng: place.coordinates.lng };
}

export function plan(from: { lat: number; lng: number }, stops: WalkStop[]): WalkPlan {
  const result = planWalk(from, stops);
  if (!result.ok) throw new Error(result.reason);
  return result.plan;
}

function random(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 14), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Il punto a `meters` dall'inizio di una linea [lat, lng]. */
export function along(path: [number, number][], meters: number): { lat: number; lng: number } {
  let left = meters;
  for (let i = 1; i < path.length; i++) {
    const a = { lat: path[i - 1][0], lng: path[i - 1][1] };
    const b = { lat: path[i][0], lng: path[i][1] };
    const length = metersBetween(a, b);
    if (left <= length && length > 0) return { lat: a.lat + ((b.lat - a.lat) * left) / length, lng: a.lng + ((b.lng - a.lng) * left) / length };
    left -= length;
  }
  return { lat: path[path.length - 1][0], lng: path[path.length - 1][1] };
}

export interface Walk {
  /** Raggio dichiarato dal GPS: il 68% dei fix ci cade dentro (deviazione per asse ≈ raggio / 1,5). */
  accuracyM?: number;
  seed?: number;
  everySeconds?: number;
  /** Secondi in cui l'errore resta simile a se stesso (0 = rumore indipendente a ogni fix). */
  memorySeconds?: number;
  /** Intervallo di metri camminati senza segnale. */
  silent?: [number, number];
  speed?: number;
}

/** Fix di chi cammina lungo `path` a passo costante, con una sosta finale di mezzo minuto. */
export function trace(path: [number, number][], total: number, walk: Walk = {}, startAt = 1_000_000): Fix[] {
  const { accuracyM = 5, seed = 1, everySeconds = 1, memorySeconds = 0, silent, speed = 1.25 } = walk;
  const next = random(seed);
  const gauss = () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());
  const sigma = accuracyM / 1.5;
  const keep = memorySeconds > 0 ? Math.exp(-everySeconds / memorySeconds) : 0;
  let east = gauss() * sigma;
  let north = gauss() * sigma;
  const fixes: Fix[] = [];
  for (let t = 0; t * speed <= total + 30 * speed; t += everySeconds) {
    east = keep * east + Math.sqrt(1 - keep * keep) * gauss() * sigma;
    north = keep * north + Math.sqrt(1 - keep * keep) * gauss() * sigma;
    const meters = Math.min(total, t * speed);
    if (silent && meters > silent[0] && meters < silent[1]) continue;
    const p = along(path, meters);
    fixes.push({ lat: p.lat + north / 110_990, lng: p.lng + east / 87_700, accuracyM, at: startAt + t * 1000 });
  }
  return fixes;
}

export interface Run {
  state: WalkState;
  events: (GuideEvent & { at: number })[];
}

export function follow(walkPlan: WalkPlan, fixes: Fix[], from: WalkState = startWalk(walkPlan)): Run {
  let state = from;
  const events: Run['events'] = [];
  for (const fix of fixes) {
    const result = advance(state, fix);
    state = result.state;
    events.push(...result.events.map((e) => ({ ...e, at: fix.at })));
  }
  return { state, events };
}
