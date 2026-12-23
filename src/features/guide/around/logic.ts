// «Intorno a me»: luoghi della guida e curiosità in ordine di distanza da un punto. Funzioni pure:
// il punto entra come argomento e non si conserva. Le distanze sono in linea d'aria.
import { STORIES, type Story } from '@/features/walk/stories';

import { ALL_PLACES } from '../catalog/data';
import { isOpenAt } from '../catalog/logic';
import type { CatalogPlace } from '../catalog/types';
import { walkMinutes } from '../catalog/walking';
import { distanceKm } from '../geo';
import type { LatLng } from '../model';

/** Si parte da 1 km (in centro sono già decine di voci) e si allarga a richiesta. */
export const RADII_M = [1000, 2000, 5000] as const;
/** Oltre l'ultimo raggio «intorno» non vuol dire più niente: si dice dov'è la cosa più vicina. */
export const MAX_RADIUS_M = RADII_M[RADII_M.length - 1];

export type AroundKind = 'all' | 'places' | 'stories';

interface Base {
  /** Unico fra luoghi e curiosità: serve anche da id della puntina. */
  key: string;
  name: string;
  point: LatLng;
  meters: number;
  minutes: number;
}

export type AroundEntry = (Base & { type: 'place'; place: CatalogPlace }) | (Base & { type: 'story'; story: Story });

export interface AroundFilter {
  kind: AroundKind;
  /** Vale solo per i luoghi: resta chi è aperto di certo (orari verificati). */
  openAt: Date | null;
}

export function aroundEntries(from: LatLng, { kind, openAt }: AroundFilter): AroundEntry[] {
  const measure = (point: LatLng) => ({ point, meters: distanceKm(from, point) * 1000, minutes: Math.max(1, walkMinutes(from, point)) });
  const places: AroundEntry[] =
    kind === 'stories'
      ? []
      : ALL_PLACES.filter((place) => !openAt || isOpenAt(place, openAt) === true).map((place) => ({ type: 'place', key: `place:${place.id}`, name: place.name, place, ...measure(place.coordinates) }));
  const stories: AroundEntry[] =
    kind === 'places' ? [] : STORIES.map((story) => ({ type: 'story', key: `story:${story.id}`, name: story.name, story, ...measure({ lat: story.lat, lng: story.lng }) }));
  return [...places, ...stories].sort((a, b) => a.meters - b.meters);
}

export const within = (entries: AroundEntry[], radiusM: number): AroundEntry[] => entries.filter((entry) => entry.meters <= radiusM);

/** Il primo raggio più largo che aggiunge qualcosa; `null` se allargare non serve. */
export function nextRadius(entries: AroundEntry[], radiusM: number): number | null {
  const now = within(entries, radiusM).length;
  return RADII_M.find((radius) => radius > radiusM && within(entries, radius).length > now) ?? null;
}

/** Metri a decine sotto il chilometro, poi chilometri con un decimale. */
export function distanceText(meters: number, locale: string): string {
  const rounded = Math.max(10, Math.round(meters / 10) * 10);
  if (rounded < 1000) return `${rounded} m`;
  return `${new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(meters / 1000)} km`;
}
