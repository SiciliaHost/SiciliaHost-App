// Le date del server sono giorni di calendario (YYYY-MM-DD): si portano a mezzogiorno UTC e si
// formattano con timeZone 'UTC', così il giorno non scivola. «Oggi» è quello di Roma.
import { romeDay } from '@/site/messaging';

export const isoToDate = (iso: string): Date => new Date(`${iso.slice(0, 10)}T12:00:00Z`);

export function addDays(iso: string, days: number): string {
  const date = isoToDate(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export const romeToday = (now: number = Date.now()): string => romeDay(now);

/** true solo per un giorno che esiste davvero (il 31 febbraio no). */
export function isIsoDay(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = isoToDate(value);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
