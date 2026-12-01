// Cosa succede dopo «Richiedi la prenotazione»: dove mostrare un errore (sempre un testo
// tradotto, mai il messaggio del server) e dove andare quando va bene.
import { toApiError, type ApiErrorKey, type ErrorMessageKey } from '@/api/errors';
import type { CreateBookingResult } from '@/site/firebaseTypes';

/** `gone`: la casa non c'è più. `unbookable`: l'host non ha i dati per ricevere la caparra. */
export type SubmitTarget = 'dates' | 'promo' | 'guests' | 'unbookable' | 'gone' | 'form';

export interface SubmitProblem {
  target: SubmitTarget;
  messageKey: ErrorMessageKey;
  /** Il server può aver registrato la richiesta anche se la risposta non è arrivata. */
  maybeSent: boolean;
}

const TARGETS: Partial<Record<ApiErrorKey, SubmitTarget>> = {
  'dates-unavailable': 'dates',
  'promo-invalid': 'promo',
  'too-many-guests': 'guests',
  'payment-details': 'unbookable',
  'not-found': 'gone',
};

export function submitProblem(error: unknown): SubmitProblem {
  const { key } = toApiError(error);
  return {
    target: TARGETS[key] ?? 'form',
    messageKey: `app.core.errors.${key}`,
    maybeSent: key === 'network' || key === 'timeout',
  };
}

export type BookingDestination =
  | { pathname: '/pagamento/[bookingId]'; params: { bookingId: string; t: string } }
  | { pathname: '/prenotazione-inviata'; params: { email?: '1' } };

export function destinationAfterBooking({ status, bookingId, paymentToken }: CreateBookingResult): BookingDestination {
  if (status !== 'pending_payment') return { pathname: '/prenotazione-inviata', params: {} };
  // Il tipo ammette un token nullo: le istruzioni sono comunque nell'email.
  if (!paymentToken) return { pathname: '/prenotazione-inviata', params: { email: '1' } };
  return { pathname: '/pagamento/[bookingId]', params: { bookingId, t: paymentToken } };
}
