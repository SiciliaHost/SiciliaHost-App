// L'elenco eventi: stessi filtri del sito (src/site/eventFilters), applicati sul telefono a un
// solo caricamento.
import type { PublicEvent } from '@/site/api';
import { romeCalendarDay } from '@/site/eventDate';
import { filterEvents, splitRunning, type EventFilters, type WhenFilter } from '@/site/eventFilters';
import { EVENT_GENRES, type EventGenre, type MultilingualText } from '@/site/types';

/** Le scelte «quando» dell'app: senza l'intervallo libero del sito (niente selettore di date). */
export const WHEN_PRESETS = ['all', 'today', 'weekend', 'week', 'month'] as const satisfies readonly WhenFilter['kind'][];
export type WhenPreset = (typeof WHEN_PRESETS)[number];

export interface EventListContext {
  nowMs: number;
  locale: keyof MultilingualText;
  genreLabel: (genre: EventGenre) => string;
}

export function buildEventList(events: PublicEvent[], filters: EventFilters, ctx: EventListContext) {
  const { running, upcoming } = splitRunning(filterEvents(events, filters, ctx), ctx.nowMs);
  return { running, upcoming, count: running.length + upcoming.length };
}

export const knownGenres = (genres: readonly string[]): EventGenre[] =>
  genres.filter((genre): genre is EventGenre => (EVENT_GENRES as readonly string[]).includes(genre));

/** Solo i generi che hanno almeno un evento da mostrare: un filtro vuoto non serve. */
export function genresOf(events: PublicEvent[], nowMs: number): EventGenre[] {
  const present = new Set(events.filter((e) => e.endAt >= nowMs).flatMap((e) => e.genres));
  return EVENT_GENRES.filter((genre) => present.has(genre));
}

// In italiano «al» si elide davanti a un suono vocalico: «fino all’8», «all’1», «all’11».
const ELIDED_DAYS = new Set(['01', '08', '11']);
export const elidesUntil = (endAt: number) => ELIDED_DAYS.has(romeCalendarDay(endAt).slice(8));
