// Calendario per gli orari dei luoghi: giorni di calendario `AAAA-MM-GG` (già in ora di Roma, come
// li dà `romeInstant`), mai `Date` locali. Funzioni pure.
import { WEEKDAYS, type Weekday } from '../../model';

export type IsoDay = string;

const parse = (day: IsoDay): Date => new Date(`${day}T00:00:00Z`);
const format = (date: Date): IsoDay => date.toISOString().slice(0, 10);

export function addDays(day: IsoDay, amount: number): IsoDay {
  const date = parse(day);
  date.setUTCDate(date.getUTCDate() + amount);
  return format(date);
}

export const weekdayOf = (day: IsoDay): Weekday => WEEKDAYS[(parse(day).getUTCDay() + 6) % 7];

/** `MM-GG` di un giorno. */
export const monthDay = (day: IsoDay): string => day.slice(5);

/** La prima domenica del mese: le domeniche gratuite dei luoghi regionali e comunali. */
export const isFirstSunday = (day: IsoDay): boolean => weekdayOf(day) === 'sun' && Number(day.slice(8, 10)) <= 7;

/** Pasqua (calendario gregoriano, algoritmo di Meeus/Jones/Butcher). */
export function easterSunday(year: number): IsoDay {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const dayOfMonth = ((h + l - 7 * m + 114) % 31) + 1;
  return `${year}-${String(month).padStart(2, '0')}-${String(dayOfMonth).padStart(2, '0')}`;
}

/** Le cinque feste per cui il Comune scrive «si prega di richiedere l'apposito orario». */
export function askTimetableDays(year: number): IsoDay[] {
  return [`${year}-01-01`, easterSunday(year), `${year}-05-01`, `${year}-08-15`, `${year}-12-25`];
}

/** Feste nazionali in cui i luoghi usano l'orario «domenica e festivi» (le cinque sopra, a parte, chiedono conferma). */
const FIXED_PUBLIC_HOLIDAYS = ['01-01', '01-06', '04-25', '05-01', '06-02', '08-15', '11-01', '12-08', '12-25', '12-26'];

export function publicHolidays(year: number): IsoDay[] {
  return [...FIXED_PUBLIC_HOLIDAYS.map((md) => `${year}-${md}`), easterSunday(year), addDays(easterSunday(year), 1)];
}

export const isPublicHoliday = (day: IsoDay): boolean => publicHolidays(Number(day.slice(0, 4))).includes(day);

export const needsTimetableRequest = (day: IsoDay): boolean => askTimetableDays(Number(day.slice(0, 4))).includes(day);

/** Il giorno `day` cade in `from`..`to` (`MM-GG`, estremi compresi; se `from` > `to` la finestra passa il capodanno). */
export function inSeason(day: IsoDay, from: string, to: string): boolean {
  const md = monthDay(day);
  return from <= to ? md >= from && md <= to : md >= from || md <= to;
}
