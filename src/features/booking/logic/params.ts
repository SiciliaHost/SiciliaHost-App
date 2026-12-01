// I parametri di prenota/[id] (li manda la scheda casa, sono tutti facoltativi) e di pagamento.
import { EMPTY_RANGE, isCompleteRange, isIsoDate, type DateRange } from './stay';

type RawParam = string | string[] | undefined;

export function firstParam(value: RawParam): string {
  return (Array.isArray(value) ? value[0] : value) ?? '';
}

export interface BookingParams {
  range: DateRange;
  guests: number;
}

export function parseBookingParams(
  raw: { checkIn?: RawParam; checkOut?: RawParam; guests?: RawParam },
  today: string
): BookingParams {
  const range = { checkIn: firstParam(raw.checkIn), checkOut: firstParam(raw.checkOut) };
  const dated = isIsoDate(range.checkIn) && isIsoDate(range.checkOut) && isCompleteRange(range) && range.checkIn >= today;
  const guests = Number(firstParam(raw.guests));
  return {
    range: dated ? range : EMPTY_RANGE,
    guests: Number.isInteger(guests) && guests >= 1 ? guests : 1,
  };
}

/** Senza capienza dichiarata il limite non si conosce: decide il server. */
export function clampGuests(guests: number, maxGuests: number | undefined): number {
  return maxGuests ? Math.min(guests, maxGuests) : guests;
}
