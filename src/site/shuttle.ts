// File copiato dal sito (SiciliaHost, ref 7bdfba1f7e0a926d9aef31ce81ba07feb85aa751): site/src/lib/shuttle.ts
// NON modificare a mano: si rigenera con `npm run sync:site`.
// site/src/lib/shuttle.ts
// Navetta per gli ospiti (2026-11-10): servizio extra, uguale per tutte le case, PAGATO ALL'AUTISTA.
// Non entra nel totale né nella caparra. Stesse tariffe di `functions/src/booking/shuttle.ts`:
// cambiarle in entrambi i posti (il server ricalcola i prezzi, quelli del sito sono solo l'anteprima).
//
// Aeroporto di Palermo 40 € a corsa, 50 € nei festivi e di notte (22:00-06:00);
// Aeroporto di Trapani 100 € a corsa (tariffa fissa). Festivi = domeniche e feste nazionali italiane.

export const SHUTTLE_AIRPORTS = ['PMO', 'TPS'] as const;
export type ShuttleAirport = (typeof SHUTTLE_AIRPORTS)[number];
export type ShuttleDirection = 'arrival' | 'departure';

export const SHUTTLE_PRICE_PALERMO = 40;
export const SHUTTLE_PRICE_PALERMO_PEAK = 50;
export const SHUTTLE_PRICE_TRAPANI = 100;
export const SHUTTLE_NIGHT_FROM_HOUR = 22;
export const SHUTTLE_NIGHT_TO_HOUR = 6;

export interface ShuttleTripInput {
  direction: ShuttleDirection;
  airport: ShuttleAirport;
  time: string | null;
}

/** Corsa come la salva il server (con il prezzo indicato). */
export interface ShuttleTrip extends ShuttleTripInput {
  price: number;
  estimated: boolean;
}

export interface ShuttleRequest {
  trips: ShuttleTrip[];
}

const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

function easter(year: number): [number, number] {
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
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return [month, day];
}

const FIXED_HOLIDAYS = new Set(['01-01', '01-06', '04-25', '05-01', '06-02', '08-15', '11-01', '12-08', '12-25', '12-26']);

export function isShuttleHoliday(isoDate: string): boolean {
  const m = DATE.exec(isoDate);
  if (!m) return false;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return false;
  if (date.getUTCDay() === 0) return true;
  if (FIXED_HOLIDAYS.has(`${m[2]}-${m[3]}`)) return true;
  const [em, ed] = easter(year);
  const monday = new Date(Date.UTC(year, em - 1, ed + 1));
  return monday.getUTCMonth() === month - 1 && monday.getUTCDate() === day;
}

export function isShuttleNight(time: string): boolean {
  const m = TIME.exec(time);
  if (!m) return false;
  const hour = Number(m[1]);
  return hour >= SHUTTLE_NIGHT_FROM_HOUR || hour < SHUTTLE_NIGHT_TO_HOUR;
}

export function shuttleTripPrice(
  airport: ShuttleAirport,
  date: string,
  time: string | null
): { price: number; estimated: boolean } {
  if (airport === 'TPS') return { price: SHUTTLE_PRICE_TRAPANI, estimated: false };
  if (isShuttleHoliday(date)) return { price: SHUTTLE_PRICE_PALERMO_PEAK, estimated: false };
  if (time === null || !TIME.test(time)) return { price: SHUTTLE_PRICE_PALERMO, estimated: true };
  return { price: isShuttleNight(time) ? SHUTTLE_PRICE_PALERMO_PEAK : SHUTTLE_PRICE_PALERMO, estimated: false };
}

/** Giorno della corsa: l'arrivo è il check-in, la partenza il check-out. */
export function shuttleTripDate(direction: ShuttleDirection, checkIn: string, checkOut: string): string {
  return direction === 'arrival' ? checkIn : checkOut;
}
