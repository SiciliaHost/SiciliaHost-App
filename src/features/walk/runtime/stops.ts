// Fin dove si va a piedi: le tratte oltre LONG_WALK_MINUTES non si camminano.
import { LONG_WALK_MINUTES, walkMinutes } from '../../guide/catalog/walking';
import { isInWalkArea, type WalkStop } from '../engine';
import type { LatLng } from './types';

/**
 * Le tappe da fare a piedi partendo da `from`, fino alla prima tratta troppo lunga (o fuori dalla zona
 * coperta), e quella tappa, che si raggiunge con un mezzo.
 */
export function walkableStops(from: LatLng, stops: readonly WalkStop[]): { walk: WalkStop[]; next: WalkStop | null } {
  const walk: WalkStop[] = [];
  let at = from;
  for (const stop of stops) {
    if (!isInWalkArea(stop) || walkMinutes(at, stop) > LONG_WALK_MINUTES) return { walk, next: stop };
    walk.push(stop);
    at = stop;
  }
  return { walk, next: null };
}
