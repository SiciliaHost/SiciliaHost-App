// Filtri, ricerca e ordinamenti del catalogo. Funzioni pure: l'ora (`now`) arriva da fuori.
import { distanceKm } from '../geo';
import { openStatus } from '../hours';
import type { LatLng } from '../model';
import { placeStatus } from '../worlds/musei/schedule';

import type { CatalogCategory, CatalogPlace, CatalogTag } from './types';

/** Minuscole e senza accenti, per cercare «sant agostino» e trovare «Sant'Agostino». */
export const normalize = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

export interface CatalogFilter {
  category?: CatalogCategory | 'all';
  tag?: CatalogTag | null;
  query?: string;
  /** Solo i luoghi aperti a quest'ora (quelli senza orari verificati non si possono dire aperti: restano fuori). */
  openAt?: Date | null;
}

/** Il luogo è aperto in quell'istante: true/false se gli orari sono verificati, null se non lo sappiamo. */
export function isOpenAt(place: CatalogPlace, at: Date): boolean | null {
  if (place.schedule) {
    const status = placeStatus(place.schedule, at);
    if (status.state === 'open' || status.state === 'always') return true;
    if (status.state === 'verify') return null;
    return false;
  }
  if (place.hours) return openStatus(place.hours, at).state === 'open';
  return null;
}

export function searchText(place: CatalogPlace, summary: string): string {
  return normalize(`${place.name} ${place.zone} ${summary}`);
}

export function filterCatalog(places: readonly CatalogPlace[], filter: CatalogFilter, summaryOf: (place: CatalogPlace) => string = () => ''): CatalogPlace[] {
  const query = normalize(filter.query ?? '');
  const words = query ? query.split(' ') : [];
  return places.filter((place) => {
    if (filter.category && filter.category !== 'all' && place.category !== filter.category) return false;
    if (filter.tag && !place.tags.includes(filter.tag)) return false;
    if (words.length > 0) {
      const text = searchText(place, summaryOf(place));
      if (!words.every((word) => text.includes(word))) return false;
    }
    if (filter.openAt && isOpenAt(place, filter.openAt) !== true) return false;
    return true;
  });
}

export const byName = (a: CatalogPlace, b: CatalogPlace): number => a.name.localeCompare(b.name, 'it');

export function sortByDistance(places: readonly CatalogPlace[], from: LatLng): CatalogPlace[] {
  return [...places].sort((a, b) => distanceKm(from, a.coordinates) - distanceKm(from, b.coordinates));
}

/** I luoghi più vicini a `place` (esclusi se stesso), con la distanza in linea d'aria. */
export function nearbyPlaces(place: CatalogPlace, all: readonly CatalogPlace[], count = 4, maxKm = 1.5): { place: CatalogPlace; km: number }[] {
  return all
    .filter((other) => other.id !== place.id)
    .map((other) => ({ place: other, km: distanceKm(place.coordinates, other.coordinates) }))
    .filter((entry) => entry.km <= maxKm)
    .sort((a, b) => a.km - b.km)
    .slice(0, count);
}

export function countByCategory(places: readonly CatalogPlace[]): Record<CatalogCategory | 'all', number> {
  const counts = { all: places.length, monument: 0, church: 0, palace: 0, museum: 0, market: 0, food: 0, district: 0, garden: 0, landmark: 0, beach: 0, town: 0, nature: 0 };
  for (const place of places) counts[place.category] += 1;
  return counts;
}
