// Parametri di rotta (da un link, dal sito o dalla ricerca) -> una ricerca valida. Ciò che non è
// valido si ignora in silenzio, come fa il sito con la sua query.
import { parseGuests } from '@/site/searchQuery';

export interface Stay {
  checkIn?: string;
  checkOut?: string;
  guests?: number;
}

export interface SearchQuery extends Stay {
  zone?: string;
}

export type RawParams = Record<string, string | string[] | undefined>;

export function firstParam(value: string | string[] | undefined): string | undefined {
  return (Array.isArray(value) ? value[0] : value)?.trim() || undefined;
}

/** YYYY-MM-DD di un giorno che esiste (il 30 febbraio no). */
export function isIsoDate(value: string | undefined): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function parseSearchQuery(raw: RawParams, today: string): SearchQuery {
  const query: SearchQuery = {};
  const zone = firstParam(raw.zone);
  if (zone) query.zone = zone;
  const checkIn = firstParam(raw.checkIn);
  if (isIsoDate(checkIn) && checkIn >= today) {
    query.checkIn = checkIn;
    // La partenza esiste solo dopo un arrivo: il backend rifiuta il resto.
    const checkOut = firstParam(raw.checkOut);
    if (isIsoDate(checkOut) && checkOut > checkIn) query.checkOut = checkOut;
  }
  const guests = parseGuests(firstParam(raw.guests));
  if (guests) query.guests = guests;
  return query;
}

export function hasSearch(query: SearchQuery): boolean {
  return !!(query.zone || query.checkIn || query.checkOut || query.guests);
}
