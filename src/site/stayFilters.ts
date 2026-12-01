// File copiato dal sito (SiciliaHost, ref 5d265c80c123b154929700e92fc90c6b93549b29): site/src/lib/stayFilters.ts
// NON modificare a mano: si rigenera con `npm run sync:site`.
import type { AmenityKey } from './types';

// Nightly-price bands in euro, [min, max) with max = null for "and above". Index 0 of the UI is "any".
export const PRICE_BANDS = [
  { min: 0, max: 60 },
  { min: 60, max: 100 },
  { min: 100, max: 150 },
  { min: 150, max: null },
] as const;

export const BEDROOM_OPTIONS = [1, 2, 3] as const; // "3" means 3 or more

export interface StayFilters {
  band: number | null; // index into PRICE_BANDS
  bedrooms: number | null; // minimum number of bedrooms
  amenities: AmenityKey[]; // every one must be offered
}

export const NO_STAY_FILTERS: StayFilters = { band: null, bedrooms: null, amenities: [] };

export interface StayFacts {
  price: number;
  bedrooms?: number;
  amenities: AmenityKey[];
}

export function matchesStayFilters(facts: StayFacts, filters: StayFilters): boolean {
  if (filters.band !== null) {
    const band = PRICE_BANDS[filters.band];
    if (!band || facts.price < band.min || (band.max !== null && facts.price >= band.max)) return false;
  }
  // A home with no bedroom count on file cannot be shown to satisfy a bedroom filter.
  if (filters.bedrooms !== null && (facts.bedrooms ?? 0) < filters.bedrooms) return false;
  return filters.amenities.every((key) => facts.amenities.includes(key));
}

export function activeFilterCount(filters: StayFilters): number {
  return (filters.band !== null ? 1 : 0) + (filters.bedrooms !== null ? 1 : 0) + filters.amenities.length;
}
