// I dati delle schermate di Esplora, tutti da '@/api'.
import { getPropertyAvailability, getPropertyDetail, searchProperties } from '@/api';

import type { SearchQuery } from './params';
import { useLoad } from './useLoad';

export function useSearchResults({ zone, checkIn, checkOut, guests }: SearchQuery) {
  return useLoad(JSON.stringify(['search', zone, checkIn, checkOut, guests]), () =>
    searchProperties({ zone, checkIn, checkOut, guests })
  );
}

/** Tutte le case pubblicate: griglia della home, zone e suggerimenti della ricerca. */
export function useCatalogue() {
  return useLoad('catalogue', () => searchProperties({}));
}

/** `data: null` = la casa non esiste (o non è più pubblicata). */
export function useHouse(id: string) {
  return useLoad(`house:${id}`, () => getPropertyDetail(id));
}

export function useAvailability(id: string) {
  return useLoad(`availability:${id}`, () => getPropertyAvailability(id));
}
