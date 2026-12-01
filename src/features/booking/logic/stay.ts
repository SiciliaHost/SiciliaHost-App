// Regole delle date del soggiorno: stesse soglie di createDirectBooking (functions/src/booking) e
// stessa aritmetica del calendario del sito. Date «AAAA-MM-GG», confrontabili come stringhe.
import type { BlockedNights } from '@/site/api';
import { addDays, isNightBlocked, latestCheckOut, nightsBetween, rangeHasBlockedNight } from '@/site/availability';
import { pickRangeDate, type DateRange } from '@/site/dateRange';

export type { DateRange };

export const MAX_NIGHTS = 90;
/** Il server dice 550 contati da «adesso» in UTC: un giorno di margine copre lo scarto con Roma. */
export const MAX_DAYS_AHEAD = 549;

export const EMPTY_RANGE: DateRange = { checkIn: '', checkOut: '' };

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  // «2027-02-30» si legge lo stesso e scivola a marzo: la data vera torna identica.
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value;
}

export function isCompleteRange({ checkIn, checkOut }: DateRange): boolean {
  return !!checkIn && !!checkOut && checkOut > checkIn;
}

export function lastCheckInDate(today: string): string {
  return addDays(today, MAX_DAYS_AHEAD);
}

export function canStartOn(date: string, blocked: BlockedNights[], today: string): boolean {
  return date >= today && date <= lastCheckInDate(today) && !isNightBlocked(date, blocked);
}

/** La partenza si sceglie solo quando c'è un arrivo e non ancora una partenza. */
export function canEndOn(date: string, range: DateRange, blocked: BlockedNights[]): boolean {
  if (!range.checkIn || range.checkOut || date <= range.checkIn) return false;
  if (date > addDays(range.checkIn, MAX_NIGHTS)) return false;
  // La mattina in cui comincia un'altra prenotazione è ancora una partenza valida.
  const latest = latestCheckOut(range.checkIn, blocked);
  return latest === null || date <= latest;
}

/** Un tocco sul calendario. Se il giorno non è ammesso torna lo stesso oggetto. */
export function pickStayDay(range: DateRange, date: string, blocked: BlockedNights[], today: string): DateRange {
  if (canEndOn(date, range, blocked)) return pickRangeDate(range, date);
  if (canStartOn(date, blocked, today)) return { checkIn: date, checkOut: '' };
  return range;
}

export type StayProblem = 'past' | 'tooFar' | 'tooLong' | 'taken';

/** Cosa non va in un soggiorno completo (anche arrivato da un link o con notti occupate dopo). */
export function stayProblem(range: DateRange, blocked: BlockedNights[], today: string): StayProblem | null {
  if (!isCompleteRange(range)) return null;
  if (range.checkIn < today) return 'past';
  if (range.checkIn > lastCheckInDate(today)) return 'tooFar';
  if (nightsBetween(range.checkIn, range.checkOut) > MAX_NIGHTS) return 'tooLong';
  if (rangeHasBlockedNight(range.checkIn, range.checkOut, blocked)) return 'taken';
  return null;
}
