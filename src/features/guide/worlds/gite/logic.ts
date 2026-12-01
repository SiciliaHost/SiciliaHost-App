// Logica pura di «Gite in un giorno».
import { distanceKm } from '../../geo';
import { beachById } from '../spiagge/data';
import { roundKm, straightKmFromPalermo } from '../spiagge/logic';
import { ITINERARIES, TRIPS, tripById, type Itinerary, type Trip, type TripTheme } from './data';

export type TripFilter = { theme?: TripTheme; commitment?: 'half' | 'full' };

export interface TripView {
  trip: Trip;
  /** In linea d'aria dal centro di Palermo (non è un tempo di viaggio). */
  straightKm: number;
}

/** Gite filtrate, dalla più vicina a Palermo alla più lontana. */
export function listTrips(filter: TripFilter = {}, trips: readonly Trip[] = TRIPS): TripView[] {
  return trips
    .filter((t) => (!filter.theme || t.themes.includes(filter.theme)) && (!filter.commitment || t.commitment.value === filter.commitment))
    .map((trip) => ({ trip, raw: straightKmFromPalermo(trip.coordinates) }))
    .sort((a, b) => a.raw - b.raw)
    .map(({ trip, raw }) => ({ trip, straightKm: roundKm(raw) }));
}

export interface ResolvedStop {
  kind: 'trip' | 'beach';
  id: string;
  name: string;
  part: 'mattina' | 'pomeriggio' | 'giornata';
}

export interface ResolvedItinerary {
  id: Itinerary['id'];
  stops: ResolvedStop[];
  /** Distanza in linea d'aria tra la prima e l'ultima tappa (0 se è una tappa sola). */
  legKm: number;
}

/** Itinerari con i nomi risolti; scarta le tappe che non esistono (non deve succedere: lo prova un test). */
export function resolveItineraries(itineraries: readonly Itinerary[] = ITINERARIES): ResolvedItinerary[] {
  return itineraries.map((it) => {
    const stops: ResolvedStop[] = [];
    const coords = [];
    for (const stop of it.stops) {
      const found = stop.kind === 'trip' ? tripById(stop.id) : beachById(stop.id);
      if (!found) continue;
      stops.push({ kind: stop.kind, id: stop.id, name: found.name, part: stop.part });
      coords.push(found.coordinates);
    }
    const legKm = coords.length > 1 ? roundKm(distanceKm(coords[0], coords[coords.length - 1])) : 0;
    return { id: it.id, stops, legKm };
  });
}

/** Itinerari in cui compare una gita. */
export const itinerariesOf = (tripId: string): Itinerary[] =>
  ITINERARIES.filter((it) => it.stops.some((s) => s.kind === 'trip' && s.id === tripId));
