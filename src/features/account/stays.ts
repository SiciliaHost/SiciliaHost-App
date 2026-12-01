// «I miei soggiorni»: ordine dell'elenco e collegamenti. Modulo puro.
import { toApiError } from '@/api/errors';
import type { MyBooking } from '@/site/firebaseTypes';

import { addDays } from './dates';

// Come functions/src/guestHub/access.ts del sito: il Guest Hub di un soggiorno si apre solo se è
// confermato e fino a 7 giorni dopo il check-out. Altrimenti il server rifiuta: niente vicoli ciechi.
const HUB_DAYS_AFTER_CHECKOUT = 7;

export function isHubOpen(booking: Pick<MyBooking, 'status' | 'checkOut'>, today: string): boolean {
  return booking.status === 'confirmed' && today <= addDays(booking.checkOut, HUB_DAYS_AFTER_CHECKOUT);
}

export function splitStays(bookings: MyBooking[], today: string): { current: MyBooking[]; past: MyBooking[] } {
  const isCurrent = (b: MyBooking) => b.status !== 'cancelled' && b.checkOut >= today;
  return {
    current: bookings.filter(isCurrent).sort((a, b) => a.checkIn.localeCompare(b.checkIn)),
    past: bookings.filter((b) => !isCurrent(b)).sort((a, b) => b.checkIn.localeCompare(a.checkIn)),
  };
}

export const hubHref = (booking: Pick<MyBooking, 'id'>): string => `/hub/${encodeURIComponent(booking.id)}`;

export const writeHostHref = (booking: Pick<MyBooking, 'id' | 'propertyId'>): string =>
  `/messaggi/nuovo?casa=${encodeURIComponent(booking.propertyId)}&prenotazione=${encodeURIComponent(booking.id)}`;

/** Chiave completa del testo per un codice Guest Hub rifiutato. */
export function redeemErrorKey(error: unknown): string {
  switch (toApiError(error).key) {
    case 'not-found':
      return 'profile.redeemInvalid';
    case 'rate-limited':
    case 'network':
    case 'timeout':
    case 'unavailable':
      return `app.core.errors.${toApiError(error).key}`;
    default:
      return 'profile.redeemError';
  }
}
