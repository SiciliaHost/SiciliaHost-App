// File copiato dal sito (SiciliaHost, ref 5d265c80c123b154929700e92fc90c6b93549b29): site/src/lib/eventDate.ts
// NON modificare a mano: si rigenera con `npm run sync:site`.
// site/src/lib/eventDate.ts
import type { MultilingualText } from './types';

type Locale = keyof MultilingualText;
const TIME_ZONE = 'Europe/Rome';

// A stable, locale-independent YYYY-MM-DD in Europe/Rome, used only to test whether two instants
// fall on the same calendar day there -- comparing raw epoch millis would be wrong near
// midnight for a timezone that isn't the runtime's own.
// Note: this makes "same-day" a Europe/Rome calendar-day comparison, not a duration check -- an
// event running 23:30->00:30 Rome time crosses local midnight and is therefore, by design,
// rendered as a 2-day range even though it's a single continuous night. That's the plan's
// documented definition of "same-day", not a bug.
export function romeCalendarDay(ms: number): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(ms));
}

export function formatEventDateBadge(startAtMs: number, locale: Locale): { day: string; month: string } {
  const date = new Date(startAtMs);
  const day = new Intl.DateTimeFormat(locale, { day: 'numeric', timeZone: TIME_ZONE }).format(date);
  const month = new Intl.DateTimeFormat(locale, { month: 'short', timeZone: TIME_ZONE }).format(date);
  return { day, month };
}

// Same calendar day (in Europe/Rome) -> "14 settembre · 21:00"; different days -> "12–14 settembre".
export function formatEventDateRange(startAtMs: number, endAtMs: number, locale: Locale): string {
  const start = new Date(startAtMs);
  const end = new Date(endAtMs);

  if (romeCalendarDay(startAtMs) === romeCalendarDay(endAtMs)) {
    const day = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', timeZone: TIME_ZONE }).format(start);
    const time = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', timeZone: TIME_ZONE }).format(
      start
    );
    return `${day} · ${time}`;
  }

  // formatRange (not two hand-formatted labels glued together) is what correctly elides a
  // shared month/year and respects each locale's day/month ordering -- e.g. it produces
  // "30 settembre – 02 ottobre" across a month boundary and "September 12 – 14" in English,
  // instead of hand-concatenation's "30–2 ottobre" / "12–September 14".
  const crossesYear = romeCalendarDay(startAtMs).slice(0, 4) !== romeCalendarDay(endAtMs).slice(0, 4);
  const rangeFormatter = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    ...(crossesYear ? { year: 'numeric' as const } : {}),
    timeZone: TIME_ZONE,
  });
  return rangeFormatter.formatRange(start, end);
}

// The detail page's "When": the full date with the weekday, and the hours.
// Same Rome day -> { date: "venerdì 4 dicembre 2026", time: "20:00 – 22:00" };
// several days -> { date: "20 – 26 novembre 2026", time: "09:00" } (opening time of the first day).
export function formatEventWhen(startAtMs: number, endAtMs: number, locale: Locale): { date: string; time: string; multiDay: boolean } {
  const start = new Date(startAtMs);
  const end = new Date(Math.max(endAtMs, startAtMs));
  const time = (d: Date) => new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', timeZone: TIME_ZONE }).format(d);
  if (romeCalendarDay(startAtMs) === romeCalendarDay(end.getTime())) {
    const date = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: TIME_ZONE }).format(start);
    const sameTime = end.getTime() - start.getTime() < 60_000;
    return { date, time: sameTime ? time(start) : `${time(start)} – ${time(end)}`, multiDay: false };
  }
  const date = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: TIME_ZONE }).formatRange(start, end);
  return { date, time: time(start), multiDay: true };
}

// Short date for page titles: "4 dic 2026", "20–26 nov 2026".
export function formatEventShortDate(startAtMs: number, endAtMs: number, locale: Locale): string {
  const formatter = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric', timeZone: TIME_ZONE });
  if (romeCalendarDay(startAtMs) === romeCalendarDay(Math.max(endAtMs, startAtMs))) return formatter.format(new Date(startAtMs));
  return formatter.formatRange(new Date(startAtMs), new Date(endAtMs));
}
