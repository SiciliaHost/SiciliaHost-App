import { WALK_METERS_PER_MINUTE } from '../../guide/catalog/walking';
import { loadGraph, snap, type Snap } from './graph';
import { AREA, toX, toY } from './projection';
import { route, type RoutePoint } from './route';
import { cumulative, legSteps } from './steps';
import type { PlanResult, Step, WalkStop } from './types';

/** Oltre questa distanza dalla strada più vicina un punto non si raggiunge a piedi. */
const SNAP_LIMIT_M = 250;

export function isInWalkArea(p: { lat: number; lng: number }): boolean {
  return p.lat >= AREA.south && p.lat <= AREA.north && p.lng >= AREA.west && p.lng <= AREA.east;
}

export const minutesFor = (meters: number): number => Math.ceil(meters / WALK_METERS_PER_MINUTE);

export function planWalk(from: { lat: number; lng: number }, stops: WalkStop[]): PlanResult {
  if (stops.length === 0) return { ok: false, reason: 'unreachable' };
  if (![from, ...stops].every(isInWalkArea)) return { ok: false, reason: 'outside' };
  const graph = loadGraph();
  const snaps: Snap[] = [];
  for (const point of [from, ...stops]) {
    const found = snap(graph, toX(point.lng), toY(point.lat), SNAP_LIMIT_M);
    if (!found) return { ok: false, reason: 'unreachable' };
    snaps.push(found);
  }

  const path: [number, number][] = [];
  const steps: Step[] = [];
  const stopAtM: number[] = [];
  let meters = 0;
  for (let leg = 0; leg < stops.length; leg++) {
    const points: RoutePoint[] | null = route(graph, snaps[leg], snaps[leg + 1]);
    if (!points) return { ok: false, reason: 'unreachable' };
    steps.push(...legSteps(points, meters));
    for (const p of points) {
      const last = path[path.length - 1];
      if (!last || last[0] !== p.lat || last[1] !== p.lng) path.push([p.lat, p.lng]);
    }
    const at = cumulative(points);
    meters += at[at.length - 1];
    stopAtM.push(meters);
    const end = points[points.length - 1];
    steps.push({ maneuver: 'arrive', street: null, lat: end.lat, lng: end.lng, atM: meters, stopIndex: leg });
  }
  return { ok: true, plan: { stops: [...stops], path, steps, meters, minutes: minutesFor(meters), stopAtM } };
}
