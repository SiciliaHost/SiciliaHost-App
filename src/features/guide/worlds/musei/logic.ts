// Filtri, domenica gratuita e itinerari dei luoghi di cultura. Funzioni pure.
import { distanceKm } from '../../geo';
import { romeInstant } from '../../hours';
import type { LatLng } from '../../model';

import { addDays, isFirstSunday } from './calendar';
import { MUSEUM_BY_ID } from './data';
import { placeStatus, resolveDay, type PlaceStatus, type Schedule } from './schedule';
import type { Itinerary, MuseumCategory, MuseumPlace } from './types';

export const MUSEUM_FILTERS = ['all', 'church', 'museum', 'palace', 'site', 'unesco'] as const;
export type MuseumFilter = (typeof MUSEUM_FILTERS)[number];

export function filterPlaces(places: MuseumPlace[], filter: MuseumFilter, options: { openNowAt?: Date } = {}): MuseumPlace[] {
  const byFilter = places.filter((place) => {
    if (filter === 'all') return true;
    if (filter === 'unesco') return place.unesco;
    return place.category === (filter as MuseumCategory);
  });
  const at = options.openNowAt;
  if (!at) return byFilter;
  return byFilter.filter((place) => {
    const status = placeStatus(place.schedule, at);
    return status.state === 'open' || status.state === 'always';
  });
}

/** Ordine di lettura: prima ciò che è aperto adesso, poi il resto per nome; i luoghi «da verificare» in fondo. */
export function sortForNow(places: MuseumPlace[], now: Date): MuseumPlace[] {
  const rank = (status: PlaceStatus): number => (status.state === 'open' || status.state === 'always' ? 0 : status.state === 'verify' ? 2 : 1);
  return [...places]
    .map((place) => ({ place, rank: rank(placeStatus(place.schedule, now)) }))
    .sort((a, b) => a.rank - b.rank || a.place.name.localeCompare(b.place.name, 'it'))
    .map((entry) => entry.place);
}

export interface FreeToday {
  free: true;
  /** Serve prenotare (la Zisa, sul sito di CoopCulture). */
  needsBooking: boolean;
}

/** Il luogo è gratuito oggi perché è la prima domenica del mese (lo dice la fonte per quel luogo). */
export function freeToday(schedule: Schedule, day: string): FreeToday | null {
  if (!schedule.firstSunday || !isFirstSunday(day)) return null;
  const resolved = resolveDay(schedule, day);
  if (resolved.kind !== 'slots' || resolved.slots.length === 0) return null;
  return { free: true, needsBooking: Boolean(schedule.firstSunday.needsBooking) };
}

/** La prima domenica del mese a partire da `day` (anche oggi), `AAAA-MM-GG`. */
export function nextFirstSunday(day: string): string {
  for (let ahead = 0; ahead <= 40; ahead += 1) {
    const candidate = addDays(day, ahead);
    if (isFirstSunday(candidate)) return candidate;
  }
  return day;
}

/** I luoghi con la domenica gratuita per fonte. */
export const placesWithFreeFirstSunday = (places: MuseumPlace[]): MuseumPlace[] => places.filter((place) => Boolean(place.schedule.firstSunday));

/** I luoghi (e le parti, come il chiostro di Monreale) con la domenica gratuita per fonte; `id` è la scheda del luogo. */
export function freeSundayNames(places: MuseumPlace[]): { id: string; name: string }[] {
  return places.flatMap((place) => [
    ...(place.schedule.firstSunday ? [{ id: place.id, name: place.name }] : []),
    ...(place.areas ?? []).filter((area) => area.schedule.firstSunday).map((area) => ({ id: place.id, name: area.name })),
  ]);
}

export interface ItineraryStop {
  place: MuseumPlace;
  status: PlaceStatus;
  /** Distanza in linea d'aria dalla tappa precedente (null per la prima). */
  kmFromPrevious: number | null;
}

export interface ItineraryPlan {
  itinerary: Itinerary;
  stops: ItineraryStop[];
  /** Somma delle tratte in linea d'aria. */
  totalKm: number;
  /** Tappe chiuse (o da verificare) all'ora data. */
  closedCount: number;
}

export function planItinerary(itinerary: Itinerary, now: Date): ItineraryPlan {
  let previous: LatLng | null = null;
  let totalKm = 0;
  const stops = itinerary.stops.map((id) => {
    const place = MUSEUM_BY_ID[id];
    const km = previous ? distanceKm(previous, place.coordinates) : null;
    if (km !== null) totalKm += km;
    previous = place.coordinates;
    return { place, status: placeStatus(place.schedule, now), kmFromPrevious: km };
  });
  const closedCount = stops.filter((s) => s.status.state !== 'open' && s.status.state !== 'always').length;
  return { itinerary, stops, totalKm, closedCount };
}

export const todayInRome = (now: Date): string => romeInstant(now).date;
