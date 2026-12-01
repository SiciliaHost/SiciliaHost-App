// L'elenco eventi dell'app: un solo caricamento, poi filtri rapidi sul telefono (categoria,
// gratis, oggi/domani/weekend oppure un giorno o un intervallo scelti sul calendario), l'elenco a
// pagine da 10 e i punti sulla mappa. Niente ricerca per testo.
import type { MapPin } from '@/ui';
import type { PublicEvent } from '@/site/api';
import { formatEventDateBadge, romeCalendarDay } from '@/site/eventDate';
import { filterEvents, splitRunning, type WhenFilter } from '@/site/eventFilters';
import { localizedText } from '@/site/localizedText';
import { EVENT_GENRES, type EventGenre, type MultilingualText } from '@/site/types';

import { addDays } from './featured';
import { isFreeEvent } from './free';

export const EVENTS_PER_PAGE = 10;

/** Oggi, domani e weekend si escludono tra loro, e anche con un giorno scelto sul calendario. */
export type QuickWhen = 'today' | 'tomorrow' | 'weekend';
export const QUICK_WHEN = ['today', 'tomorrow', 'weekend'] as const satisfies readonly QuickWhen[];

export interface DayRange {
  /** YYYY-MM-DD (Roma). */
  from: string;
  /** Uguale a `from` per un solo giorno. */
  to: string;
}

export interface EventsQuery {
  genre: EventGenre | null;
  /** «Solo gratis»: si combina con tutto il resto. */
  free: boolean;
  quick: QuickWhen | null;
  range: DayRange | null;
}

export const NO_EVENTS_QUERY: EventsQuery = { genre: null, free: false, quick: null, range: null };

export const setQuick = (query: EventsQuery, quick: QuickWhen | null): EventsQuery => ({ ...query, quick, range: null });

/** Date dal calendario: un giorno o un intervallo (anche al contrario). `null` le toglie. */
export function setRange(query: EventsQuery, range: DayRange | null): EventsQuery {
  if (!range) return { ...query, range: null };
  const [from, to] = range.from <= range.to ? [range.from, range.to] : [range.to, range.from];
  return { ...query, range: { from, to }, quick: null };
}

export const activeFilterCount = (query: EventsQuery): number =>
  (query.genre ? 1 : 0) + (query.free ? 1 : 0) + (query.quick || query.range ? 1 : 0);

const whenOf = (query: EventsQuery, nowMs: number): WhenFilter => {
  if (query.range) return { kind: 'range', ...query.range };
  if (query.quick === 'today') return { kind: 'today' };
  if (query.quick === 'weekend') return { kind: 'weekend' };
  if (query.quick === 'tomorrow') {
    const tomorrow = addDays(romeCalendarDay(nowMs), 1);
    return { kind: 'range', from: tomorrow, to: tomorrow };
  }
  return { kind: 'all' };
};

/**
 * Gli eventi che passano i filtri: niente finiti; prima quelli in corso da più giorni (per fine),
 * poi gli altri per inizio. Un evento che dura più giorni c'è in ognuno dei suoi giorni.
 */
export function applyEventsQuery(events: PublicEvent[], query: EventsQuery, nowMs: number): PublicEvent[] {
  const matching = filterEvents(
    events,
    { genre: query.genre, when: whenOf(query, nowMs), query: '' },
    { nowMs, locale: 'it', genreLabel: (genre) => genre }
  ).filter((event) => !query.free || isFreeEvent(event.priceInfo));
  const { running, upcoming } = splitRunning(matching, nowMs);
  upcoming.sort((a, b) => a.startAt - b.startAt || a.endAt - b.endAt || a.id.localeCompare(b.id));
  return [...running, ...upcoming];
}

/** Gli eventi di `list` che sono già nel primo piano non si ripetono nell'elenco sotto. */
export const withoutFeatured = (list: PublicEvent[], featured: PublicEvent[]): PublicEvent[] => {
  const ids = new Set(featured.map((event) => event.id));
  return list.filter((event) => !ids.has(event.id));
};

export interface Page<T> {
  items: T[];
  /** Da 0, già riportata dentro i limiti. */
  page: number;
  pageCount: number;
  total: number;
  /** Quanti ce ne sono nella pagina successiva (per «Prossimi 10»). */
  nextCount: number;
}

export function paginate<T>(items: T[], page: number, size = EVENTS_PER_PAGE): Page<T> {
  const pageCount = Math.max(1, Math.ceil(items.length / size));
  const current = Math.min(Math.max(0, Math.floor(page) || 0), pageCount - 1);
  return {
    items: items.slice(current * size, (current + 1) * size),
    page: current,
    pageCount,
    total: items.length,
    nextCount: Math.max(0, Math.min(size, items.length - (current + 1) * size)),
  };
}

export const hasPosition = (event: PublicEvent): event is PublicEvent & { coordinates: { lat: number; lng: number } } =>
  !!event.coordinates && Number.isFinite(event.coordinates.lat) && Number.isFinite(event.coordinates.lng);

/** Un punto per ogni evento con posizione; la pillola dice il giorno («5 dic»). */
export function eventPins(events: PublicEvent[], language: keyof MultilingualText): { pins: MapPin[]; withoutPosition: number } {
  const pins = events.filter(hasPosition).map((event) => {
    const badge = formatEventDateBadge(event.startAt, language);
    const title = localizedText(event.title, language);
    return {
      id: event.id,
      lat: event.coordinates.lat,
      lng: event.coordinates.lng,
      label: `${badge.day} ${badge.month}`,
      accessibilityLabel: title,
    };
  });
  return { pins, withoutPosition: events.length - pins.length };
}

export const knownGenres = (genres: readonly string[]): EventGenre[] =>
  genres.filter((genre): genre is EventGenre => (EVENT_GENRES as readonly string[]).includes(genre));

/** Le categorie con almeno un evento da mostrare, nell'ordine del sito, e quanti eventi hanno. */
export function genreCounts(events: PublicEvent[], nowMs: number): { genre: EventGenre; count: number }[] {
  const live = events.filter((event) => event.endAt >= nowMs);
  return EVENT_GENRES.map((genre) => ({ genre, count: live.filter((event) => event.genres.includes(genre)).length })).filter(
    (entry) => entry.count > 0
  );
}

// In italiano «al» si elide davanti a un suono vocalico: «fino all’8», «all’1», «all’11».
const ELIDED_DAYS = new Set(['01', '08', '11']);
export const elidesUntil = (endAt: number) => ELIDED_DAYS.has(romeCalendarDay(endAt).slice(8));

/** In corso da più giorni: sulla scheda si dice «fino al …» al posto dell'intervallo. */
export const isRunning = (event: PublicEvent, nowMs: number): boolean =>
  event.startAt <= nowMs && event.endAt > nowMs && romeCalendarDay(event.startAt) !== romeCalendarDay(event.endAt);
