// Dal percorso alle tratte: tempi a piedi stimati, permanenza, orari di arrivo e (se l'ora è nota)
// stato di apertura di ogni tappa. Funzioni pure: i luoghi arrivano da `resolve`.
import { formatMinutes } from '../hours';
import type { CatalogPlace } from '../catalog/types';
import { legsOf, LONG_WALK_MINUTES, totalWalkMinutes, type Leg } from '../catalog/walking';

import type { GuideRoute, RouteStop } from './model';

export interface PlannedStop {
  stop: RouteStop;
  place: CatalogPlace;
  stayMinutes: number;
  /** Tratta dalla tappa precedente (null per la prima). */
  leg: Leg | null;
  /** La tratta supera i 40 minuti a piedi: meglio un mezzo (la scheda offre «Bus e tram»). */
  longLeg: boolean;
  /** Solo con orario di partenza: arrivo e partenza «HH:MM» (ora di Roma). */
  arrive?: string;
  depart?: string;
}

export interface PlannedRoute {
  route: GuideRoute;
  stops: PlannedStop[];
  walkMinutes: number;
  stayMinutes: number;
  totalMinutes: number;
  km: number;
}

export function planRoute(route: GuideRoute, resolve: (id: string) => CatalogPlace | undefined): PlannedRoute {
  const places = route.stops.map((stop) => ({ stop, place: resolve(stop.placeId) })).filter((entry): entry is { stop: RouteStop; place: CatalogPlace } => Boolean(entry.place));
  const legs = legsOf(places.map((entry) => entry.place.coordinates));
  let clock = route.startMinutes;
  const stops: PlannedStop[] = places.map(({ stop, place }, index) => {
    const leg = index === 0 ? null : legs[index - 1];
    const stay = stop.stayMinutes ?? place.visitMinutes;
    let arrive: string | undefined;
    let depart: string | undefined;
    if (clock !== undefined) {
      clock += leg?.minutes ?? 0;
      arrive = formatMinutes(clock);
      clock += stay;
      depart = formatMinutes(clock);
    }
    return { stop, place, stayMinutes: stay, leg, longLeg: (leg?.minutes ?? 0) > LONG_WALK_MINUTES, arrive, depart };
  });
  const walk = totalWalkMinutes(legs);
  const stay = stops.reduce((sum, s) => sum + s.stayMinutes, 0);
  return { route, stops, walkMinutes: walk, stayMinutes: stay, totalMinutes: walk + stay, km: legs.reduce((sum, leg) => sum + leg.km, 0) };
}
