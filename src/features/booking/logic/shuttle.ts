// Navetta facoltativa nel modulo (si paga all'autista, fuori dal totale). Stato e corse come
// ShuttleOption del sito; il server rifiuta orari diversi da HH:MM (booking/shuttle.ts).
import {
  shuttleTripDate,
  shuttleTripPrice,
  type ShuttleAirport,
  type ShuttleDirection,
  type ShuttleTripInput,
} from '@/site/shuttle';

import { isCompleteRange, type DateRange } from './stay';

export interface TripChoice {
  airport: ShuttleAirport | 'none';
  time: string;
}

export interface ShuttleFormState {
  on: boolean;
  arrival: TripChoice;
  departure: TripChoice;
}

export const SHUTTLE_DIRECTIONS: readonly ShuttleDirection[] = ['arrival', 'departure'];

export const initialShuttleState: ShuttleFormState = {
  on: false,
  arrival: { airport: 'PMO', time: '' },
  departure: { airport: 'PMO', time: '' },
};

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export const isValidTime = (value: string) => TIME.test(value);

/**
 * L'orario si scrive con il tastierino numerico: i due punti li mette l'app. Un'ora che comincia
 * per 3-9 può essere solo di una cifra («930» → «09:30»).
 */
export function formatTimeInput(raw: string): string {
  let digits = raw.replace(/\D/g, '');
  if (/^[3-9]/.test(digits)) digits = `0${digits}`;
  digits = digits.slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}:${digits.slice(2)}` : digits;
}

/** Corse con un orario scritto a metà o impossibile, fra quelle che si manderebbero. */
export function invalidTimes(state: ShuttleFormState): ShuttleDirection[] {
  if (!state.on) return [];
  return SHUTTLE_DIRECTIONS.filter((direction) => {
    const { airport, time } = state[direction];
    return airport !== 'none' && time !== '' && !isValidTime(time);
  });
}

/** Corse da inviare al server (senza prezzi: li calcola lui); `undefined` senza navetta. */
export function shuttleTripsFromState(state: ShuttleFormState): { trips: ShuttleTripInput[] } | undefined {
  if (!state.on) return undefined;
  const trips: ShuttleTripInput[] = [];
  for (const direction of SHUTTLE_DIRECTIONS) {
    const { airport, time } = state[direction];
    if (airport === 'none') continue;
    trips.push({ direction, airport, time: time || null });
  }
  return trips.length > 0 ? { trips } : undefined;
}

export function tripQuote(
  direction: ShuttleDirection,
  choice: TripChoice,
  range: DateRange
): { price: number; estimated: boolean } | null {
  if (choice.airport === 'none' || !isCompleteRange(range)) return null;
  const date = shuttleTripDate(direction, range.checkIn, range.checkOut);
  return shuttleTripPrice(choice.airport, date, isValidTime(choice.time) ? choice.time : null);
}
