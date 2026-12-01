// Il «primo piano» degli eventi: oggi e domani; se sono pochi, i giorni seguenti fino a 7; mai
// eventi che durano più di una settimana. Porta di site/src/lib/eventProgramme.ts
// (`featuredEvents`, `isLongEvent`, `daySpan`, `listingDays`): modulo puro, giorni di calendario
// a Roma (YYYY-MM-DD).
import type { PublicEvent } from '@/site/api';
import { romeCalendarDay } from '@/site/eventDate';
import { normalizeSearch } from '@/site/eventFilters';

/** Più giorni di calendario di questi tra il primo e l'ultimo: una mostra, una stagione. */
export const LONG_EVENT_MAX_SPAN_DAYS = 7;
const DAY_MS = 24 * 3600_000;

type Span = Pick<PublicEvent, 'startAt' | 'endAt'>;

/** Somma giorni a un YYYY-MM-DD ancorando a mezzogiorno UTC: l'ora legale non sposta il giorno. */
export function addDays(day: string, n: number): string {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + n);
  return date.toISOString().slice(0, 10);
}

const dayNumber = (day: string) => Math.round(new Date(`${day}T12:00:00Z`).getTime() / DAY_MS);

/** Giorni di calendario (Roma) tra il giorno d'inizio e quello di fine: 0 per una serata. */
export function daySpan(event: Span): number {
  return Math.max(0, dayNumber(romeCalendarDay(event.endAt)) - dayNumber(romeCalendarDay(event.startAt)));
}

/** Mai in primo piano: dura più di una settimana. */
export const isLongEvent = (event: Span): boolean => daySpan(event) > LONG_EVENT_MAX_SPAN_DAYS;

/** Una sola sessione (una serata, una notte oltre la mezzanotte) e non qualcosa aperto per giorni. */
export const isSingleSession = (event: Span): boolean => event.endAt - event.startAt < DAY_MS;

/**
 * I giorni dell'agenda in cui un evento compare, da `fromDay` in poi. Una sessione singola resta
 * nel giorno in cui comincia (una serata che finisce alle 3 non è «domani»); ciò che è aperto per
 * più giorni compare in ciascuno.
 */
export function listingDays(event: Span, fromDay: string): string[] {
  const start = romeCalendarDay(event.startAt);
  const first = start < fromDay ? fromDay : start;
  if (isSingleSession(event)) return [first];
  const last = romeCalendarDay(event.endAt);
  const days: string[] = [];
  for (let day = first; day <= last; day = addDays(day, 1)) days.push(day);
  return days;
}

export interface FeaturedEntry {
  event: PublicEvent;
  /** Il giorno per cui è in primo piano: oggi, domani o uno dei seguenti. */
  day: string;
}

export interface FeaturedOptions {
  /** Sotto questa soglia i giorni seguenti riempiono la fila, un giorno intero alla volta. */
  min: number;
  max: number;
  /** L'ultimo giorno che può riempire la fila, contato da oggi. */
  horizonDays?: number;
}

/** Valori di partenza dell'app (sul sito: `FEATURED` di EventsBrowser). */
export const FEATURED_DEFAULTS: FeaturedOptions = { min: 4, max: 8, horizonDays: 7 };

/**
 * Gli eventi di oggi e di domani, i più vicini per primi; con meno di `min` i giorni seguenti
 * riempiono. Mai quelli lunghi, mai finiti; lo stesso evento pubblicato due volte (due fonti) una
 * volta sola.
 */
export function featuredEvents(events: PublicEvent[], nowMs: number, options: FeaturedOptions = FEATURED_DEFAULTS): FeaturedEntry[] {
  const { min, max, horizonDays = 7 } = options;
  const today = romeCalendarDay(nowMs);
  const seen = new Set<string>();
  const candidates: FeaturedEntry[] = [];
  for (const event of [...events].sort((a, b) => a.startAt - b.startAt || a.id.localeCompare(b.id))) {
    if (event.endAt <= nowMs || isLongEvent(event)) continue;
    const key = `${normalizeSearch(event.title.it ?? '')}|${romeCalendarDay(event.startAt)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    candidates.push({ event, day: listingDays(event, today)[0] });
  }

  const tomorrow = addDays(today, 1);
  const picked = candidates.filter((candidate) => candidate.day <= tomorrow);
  for (let offset = 2; picked.length < min && offset <= horizonDays; offset++) {
    const day = addDays(today, offset);
    picked.push(...candidates.filter((candidate) => candidate.day === day));
  }

  // Giorno per giorno; dentro il giorno prima le serate (un evento aperto per giorni non è «la
  // scelta di stasera»), prima chi ha la locandina, poi per ora (ciò che è in corso conta come ora).
  const sortKey = (entry: FeaturedEntry) => Math.max(entry.event.startAt, nowMs);
  const rank = (entry: FeaturedEntry) => (isSingleSession(entry.event) ? 0 : 2) + (entry.event.posterUrl ? 0 : 1);
  return picked
    .sort(
      (a, b) =>
        (a.day < b.day ? -1 : a.day > b.day ? 1 : 0) || rank(a) - rank(b) || sortKey(a) - sortKey(b) || a.event.startAt - b.event.startAt
    )
    .slice(0, max);
}
