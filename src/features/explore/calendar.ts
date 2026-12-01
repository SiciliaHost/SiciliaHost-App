// Il calendario di ricerca e disponibilità. Porta di `dayState` di
// site/src/components/property/AvailabilityCalendar.tsx; la scelta di un giorno è `pickRangeDate`.
import type { BlockedNights, PropertyDetail } from '@/api';
import { isNightBlocked, latestCheckOut, rangeHasBlockedNight } from '@/site/availability';
import { applyPromotions, guestSurcharge, resolveNightlyRate } from '@/site/pricePreview';

import type { Stay } from './params';

export const MONTHS_AHEAD = 12;

/** L'inverso di `monthIndex` di @/site/dateRange (mese da 0). */
export function monthOf(index: number): { year: number; month: number } {
  return { year: Math.floor(index / 12), month: index % 12 };
}

/** L'ultimo giorno del dodicesimo mese, contando quello di oggi. */
export function lastSelectableDate(today: string): string {
  const [year, month] = today.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1 + MONTHS_AHEAD, 0)).toISOString().slice(0, 10);
}

export interface CalendarContext {
  today: string;
  checkIn: string;
  checkOut: string;
  blocked: BlockedNights[];
}

export interface DayState {
  past: boolean;
  taken: boolean;
  disabled: boolean;
  selected: 'start' | 'end' | null;
  inRange: boolean;
  /** La prima notte occupata dopo l'arrivo: quella mattina è ancora una partenza valida. */
  checkOutOnly: boolean;
}

export function dayState(date: string, { today, checkIn, checkOut, blocked }: CalendarContext): DayState {
  const past = date < today;
  const taken = isNightBlocked(date, blocked);
  const picking = !!checkIn && !checkOut;
  const limit = picking ? latestCheckOut(checkIn, blocked) : null;
  const choosingCheckOut = picking && date > checkIn;
  // Prima dell'arrivo scelto (o su di esso) un giorno libero sposta l'arrivo.
  const unavailable = choosingCheckOut ? limit !== null && date > limit : past || taken;
  const checkOutOnly = picking && date === limit;
  return {
    past,
    taken: taken && !checkOutOnly,
    disabled: unavailable || date > lastSelectableDate(today),
    selected: date === checkIn ? 'start' : date === checkOut ? 'end' : null,
    inRange: !!checkIn && !!checkOut && date > checkIn && date < checkOut,
    checkOutOnly,
  };
}

type PricedHouse = Pick<PropertyDetail, 'basePricePerNight' | 'seasonalRates' | 'guestSurcharges' | 'promotions'>;

/** Prezzo indicativo di una notte, come sul calendario del sito. */
export function nightlyPrice(date: string, house: PricedHouse, guests?: number): number {
  const gross = resolveNightlyRate(date, house.basePricePerNight, house.seasonalRates) + guestSurcharge(guests, house.guestSurcharges);
  return applyPromotions(Math.round(gross * 100) / 100, date, house.promotions);
}

/** Le date arrivate con la ricerca si lasciano cadere se toccano notti già occupate. */
export function reconcileDates(stay: Stay, blocked: BlockedNights[]): Stay {
  const { checkIn, checkOut, ...rest } = stay;
  if (!checkIn) return stay;
  const conflict = checkOut ? rangeHasBlockedNight(checkIn, checkOut, blocked) : isNightBlocked(checkIn, blocked);
  return conflict ? rest : stay;
}
