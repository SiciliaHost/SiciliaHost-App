// File copiato dal sito (SiciliaHost, ref 5d265c80c123b154929700e92fc90c6b93549b29): site/src/lib/dateRange.ts
// NON modificare a mano: si rigenera con `npm run sync:site`.
// site/src/lib/dateRange.ts
import { addDays } from './availability';

export interface DateRange {
  checkIn: string;
  checkOut: string;
}

// One tap on the search calendar. The first tap is the arrival; a later day completes the stay;
// anything else (an earlier day, the same day, or a tap once the stay is complete) starts again
// from that day. The result never has checkOut <= checkIn, which the backend rejects.
export function pickRangeDate(range: DateRange, date: string): DateRange {
  if (range.checkIn && !range.checkOut && date > range.checkIn) {
    return { checkIn: range.checkIn, checkOut: date };
  }
  return { checkIn: date, checkOut: '' };
}

// Where the keyboard focus goes from `date` on a calendar that starts its weeks on Monday.
// Returns null for a key the calendar does not handle.
export function moveCalendarFocus(date: string, key: string): string | null {
  const weekday = (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7; // Monday = 0
  switch (key) {
    case 'ArrowLeft':
      return addDays(date, -1);
    case 'ArrowRight':
      return addDays(date, 1);
    case 'ArrowUp':
      return addDays(date, -7);
    case 'ArrowDown':
      return addDays(date, 7);
    case 'Home':
      return addDays(date, -weekday);
    case 'End':
      return addDays(date, 6 - weekday);
    case 'PageUp':
      return shiftMonth(date, -1);
    case 'PageDown':
      return shiftMonth(date, 1);
    default:
      return null;
  }
}

// Same day of the previous/next month, clamped to that month's length (31 March -> 30 April).
function shiftMonth(date: string, delta: number): string {
  const [year, month, day] = date.split('-').map(Number);
  const target = new Date(Date.UTC(year, month - 1 + delta, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(day, lastDay));
  return target.toISOString().slice(0, 10);
}

export function clampDate(date: string, min: string, max: string): string {
  return date < min ? min : date > max ? max : date;
}

// "2027-03" style key of a date's month, as a running number so months can be compared and
// offset across years.
export function monthIndex(date: string): number {
  const [year, month] = date.split('-').map(Number);
  return year * 12 + (month - 1);
}
