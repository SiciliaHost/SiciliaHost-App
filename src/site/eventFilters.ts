// File copiato dal sito (SiciliaHost, ref 7bdfba1f7e0a926d9aef31ce81ba07feb85aa751): site/src/lib/eventFilters.ts
// NON modificare a mano: si rigenera con `npm run sync:site`.
// site/src/lib/eventFilters.ts
// Pure filtering logic for the public events page. All calendar-day maths is done in Europe/Rome.
import type { PublicEvent } from './api';
import type { EventGenre, MultilingualText } from './types';
import { romeCalendarDay } from './eventDate';

type Locale = keyof MultilingualText;

export type WhenFilter =
  | { kind: 'all' }
  | { kind: 'today' }
  | { kind: 'weekend' }
  | { kind: 'week' }
  | { kind: 'month' }
  | { kind: 'range'; from: string; to: string }; // YYYY-MM-DD, from <= to

export interface EventFilters {
  genre: EventGenre | null;
  when: WhenFilter;
  query: string;
}

export const NO_EVENT_FILTERS: EventFilters = { genre: null, when: { kind: 'all' }, query: '' };

const ROME_WEEKDAY = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'Europe/Rome' });
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// Day arithmetic on YYYY-MM-DD strings, anchored at 12:00 UTC so DST never shifts the day.
export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function lastDayOfMonth(day: string): string {
  const [y, m] = day.split('-').map(Number);
  const d = new Date(Date.UTC(y, m, 0, 12)); // day 0 of next month
  return d.toISOString().slice(0, 10);
}

export function dayRange(when: WhenFilter, nowMs: number): { from: string; to: string } | null {
  if (when.kind === 'all') return null;
  if (when.kind === 'range') {
    return when.from <= when.to ? { from: when.from, to: when.to } : { from: when.to, to: when.from };
  }
  const today = romeCalendarDay(nowMs);
  switch (when.kind) {
    case 'today':
      return { from: today, to: today };
    case 'week':
      return { from: today, to: addDays(today, 6) };
    case 'month':
      return { from: today, to: lastDayOfMonth(today) };
    case 'weekend': {
      const dow = WEEKDAYS.indexOf(ROME_WEEKDAY.format(new Date(nowMs))); // 0 = Sun
      if (dow === 0) return { from: today, to: today };
      if (dow === 6) return { from: today, to: addDays(today, 1) };
      if (dow === 5) return { from: today, to: addDays(today, 2) };
      const friday = addDays(today, 5 - dow); // Mon..Thu
      return { from: friday, to: addDays(friday, 2) };
    }
  }
}

export function overlapsDays(event: Pick<PublicEvent, 'startAt' | 'endAt'>, range: { from: string; to: string }): boolean {
  return romeCalendarDay(event.startAt) <= range.to && romeCalendarDay(event.endAt) >= range.from;
}

export function normalizeSearch(text: string): string {
  return text
    .toLowerCase()
    .replace(/ł/g, 'l')
    .replace(/ß/g, 'ss')
    .replace(/æ/g, 'ae')
    .replace(/œ/g, 'oe')
    .replace(/ø/g, 'o')
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function matchesQuery(event: PublicEvent, query: string, locale: Locale, genreLabel: (g: EventGenre) => string): boolean {
  const words = normalizeSearch(query).split(' ').filter(Boolean);
  if (words.length === 0) return true;
  const haystack = normalizeSearch(
    [
      event.title[locale],
      event.title.it,
      event.venueName,
      event.address,
      event.description[locale],
      event.description.it,
      ...event.genres.map(genreLabel),
      ...(event.performers ?? []),
    ]
      .filter((s): s is string => typeof s === 'string' && s.length > 0)
      .join(' ')
  );
  return words.every((w) => haystack.includes(w));
}

export function filterEvents(
  events: PublicEvent[],
  f: EventFilters,
  ctx: { nowMs: number; locale: Locale; genreLabel: (g: EventGenre) => string }
): PublicEvent[] {
  const range = dayRange(f.when, ctx.nowMs);
  return events.filter(
    (e) =>
      e.endAt >= ctx.nowMs &&
      (!f.genre || e.genres.includes(f.genre)) &&
      (!range || overlapsDays(e, range)) &&
      matchesQuery(e, f.query, ctx.locale, ctx.genreLabel)
  );
}

export function splitRunning(events: PublicEvent[], nowMs: number): { running: PublicEvent[]; upcoming: PublicEvent[] } {
  const running: PublicEvent[] = [];
  const upcoming: PublicEvent[] = [];
  for (const e of events) {
    if (e.startAt <= nowMs && e.endAt > nowMs && romeCalendarDay(e.startAt) !== romeCalendarDay(e.endAt)) running.push(e);
    else upcoming.push(e);
  }
  running.sort((a, b) => a.endAt - b.endAt);
  return { running, upcoming };
}

export function activeFilterCount(f: EventFilters): number {
  return (f.genre ? 1 : 0) + (f.when.kind !== 'all' ? 1 : 0);
}
