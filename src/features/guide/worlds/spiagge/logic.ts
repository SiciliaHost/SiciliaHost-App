// Logica pura di «Spiagge»: filtri, ordine, tipo di giornata. Niente rete, niente React.
import { distanceKm, PALERMO_CENTER } from '../../geo';
import type { LatLng } from '../../model';

import { BEACHES, type Beach, type BeachGround } from './data';
import type { TransitMode } from './sources';

/** Distanza in linea d'aria dal centro di Palermo (Quattro Canti), in km. Non è un tempo di viaggio. */
export const straightKmFromPalermo = (to: LatLng) => distanceKm(PALERMO_CENTER.coordinates, to);

/** Arrotonda per mostrare «circa 12 km»: sotto i 10 km al km intero, sopra a 5 km. */
export function roundKm(km: number): number {
  return km < 10 ? Math.max(1, Math.round(km)) : Math.round(km / 5) * 5;
}

/** Oltre questa distanza in linea d'aria non è «una mattina al mare»: si dice onestamente. */
export const FULL_DAY_KM = 35;

export type TransitFilter = 'any' | 'train' | 'bus' | 'carOnly';

export interface BeachFilters {
  /** Vuoto = tutti i fondi. Le spiagge senza un fondo scritto da una fonte restano fuori da un filtro attivo. */
  grounds: readonly BeachGround[];
  transit: TransitFilter;
  reserveOnly: boolean;
}

export const NO_FILTERS: BeachFilters = { grounds: [], transit: 'any', reserveOnly: false };

const hasMode = (beach: Beach, mode: TransitMode) => beach.transit.some((option) => option.mode === mode);

export function matchesFilters(beach: Beach, filters: BeachFilters): boolean {
  if (filters.grounds.length > 0 && (!beach.ground || !filters.grounds.includes(beach.ground.value))) return false;
  if (filters.reserveOnly && !beach.reserve) return false;
  switch (filters.transit) {
    case 'train':
      return hasMode(beach, 'train');
    case 'bus':
      return hasMode(beach, 'bus');
    case 'carOnly':
      return beach.transit.length === 0;
    default:
      return true;
  }
}

export interface BeachView {
  beach: Beach;
  /** Distanza in linea d'aria dal centro di Palermo, arrotondata: «circa N km». */
  straightKm: number;
  /** Più di mezza giornata tra andata e ritorno: giornata intera. */
  fullDay: boolean;
}

/** Spiagge che passano i filtri, dalla più vicina a Palermo alla più lontana. */
export function listBeaches(filters: BeachFilters = NO_FILTERS, beaches: readonly Beach[] = BEACHES): BeachView[] {
  return beaches
    .filter((beach) => matchesFilters(beach, filters))
    .map((beach) => {
      const km = straightKmFromPalermo(beach.coordinates);
      return { beach, straightKm: roundKm(km), fullDay: km > FULL_DAY_KM, rawKm: km };
    })
    .sort((a, b) => a.rawKm - b.rawKm)
    .map(({ beach, straightKm, fullDay }) => ({ beach, straightKm, fullDay }));
}

/** Aggiunge o toglie un fondo dal filtro. */
export function toggleGround(filters: BeachFilters, ground: BeachGround): BeachFilters {
  const has = filters.grounds.includes(ground);
  return { ...filters, grounds: has ? filters.grounds.filter((g) => g !== ground) : [...filters.grounds, ground] };
}

export const isDefaultFilters = (filters: BeachFilters) =>
  filters.grounds.length === 0 && filters.transit === 'any' && !filters.reserveOnly;
