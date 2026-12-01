// File copiato dal sito (SiciliaHost, ref 5d265c80c123b154929700e92fc90c6b93549b29): site/src/lib/availability.ts
// NON modificare a mano: si rigenera con `npm run sync:site`.
// site/src/lib/availability.ts
import type { BlockedNights } from './api';

// Calendar arithmetic on bare "YYYY-MM-DD" strings, stepped in UTC like pricePreview.ts so a
// visitor's own timezone can never shift a day.
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export function addDays(date: string, days: number): string {
  return new Date(new Date(`${date}T00:00:00Z`).getTime() + days * ONE_DAY_MS).toISOString().slice(0, 10);
}

export function nightsBetween(checkIn: string, checkOut: string): number {
  return Math.round((Date.parse(`${checkOut}T00:00:00Z`) - Date.parse(`${checkIn}T00:00:00Z`)) / ONE_DAY_MS);
}

// The visitor's own "today", as a date string (what the date inputs' min= already uses).
export function todayString(now = new Date()): string {
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

// Is the night starting on `date` taken? Half-open, like the backend: a stay's check-out
// morning is not one of its nights.
export function isNightBlocked(date: string, blocked: BlockedNights[]): boolean {
  return blocked.some((range) => date >= range.start && date < range.end);
}

// The latest check-out a stay starting on `checkIn` can have: the first taken night after it
// (that morning is still a valid check-out), or null when nothing blocks the way.
export function latestCheckOut(checkIn: string, blocked: BlockedNights[]): string | null {
  let latest: string | null = null;
  for (const range of blocked) {
    if (range.start > checkIn && (latest === null || range.start < latest)) latest = range.start;
  }
  return latest;
}

// Would [checkIn, checkOut) collide with any taken night? Same test as overlap.ts.
export function rangeHasBlockedNight(checkIn: string, checkOut: string, blocked: BlockedNights[]): boolean {
  return blocked.some((range) => checkIn < range.end && range.start < checkOut);
}

export interface MonthCell {
  date: string;
  day: number;
}

// One month as calendar rows starting on Monday (the Italian convention), padded with nulls.
export function monthGrid(year: number, month: number): (MonthCell | null)[] {
  const first = new Date(Date.UTC(year, month, 1));
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const leading = (first.getUTCDay() + 6) % 7;
  const cells: (MonthCell | null)[] = Array.from({ length: leading }, () => null);
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push({ date: new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10), day });
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}
