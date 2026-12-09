// Tempi a piedi stimati: distanza in linea d'aria × 1,3 (le strade non sono rette), a 4,5 km/h
// (75 m al minuto). È una stima dichiarata come tale: nessuna app di mappe è interrogata.
import { distanceKm } from '../geo';
import type { LatLng } from '../model';

export const WALK_DETOUR = 1.3;
export const WALK_METERS_PER_MINUTE = 75;

/** Minuti a piedi fra due punti, arrotondati per eccesso al minuto (mai meno di 1 se i punti sono diversi). */
export function walkMinutes(a: LatLng, b: LatLng): number {
  const meters = distanceKm(a, b) * 1000 * WALK_DETOUR;
  if (meters < 15) return 0;
  return Math.max(1, Math.ceil(meters / WALK_METERS_PER_MINUTE));
}

/** Oltre questa distanza (a piedi stimata) la tratta non è «a piedi»: i percorsi la segnalano. */
export const LONG_WALK_MINUTES = 40;

export interface Leg {
  from: LatLng;
  to: LatLng;
  km: number;
  minutes: number;
}

export function legsOf(points: LatLng[]): Leg[] {
  return points.slice(1).map((to, index) => {
    const from = points[index];
    return { from, to, km: distanceKm(from, to), minutes: walkMinutes(from, to) };
  });
}

export const totalWalkMinutes = (legs: Leg[]): number => legs.reduce((sum, leg) => sum + leg.minutes, 0);

/** «1 h 20» / «45 min»: non dipende da Intl, e le lingue usano la stessa forma breve. */
export function formatDuration(minutes: number): string {
  const total = Math.max(0, Math.round(minutes));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, '0')}`;
}
