// Prenotazione e caparra (nessun pagamento in app: la caparra si versa all'host).
import type { CreateBookingInput, CreateBookingResult, DepositPaymentData } from '@/site/firebaseTypes';

import { call } from './callables';

export function createDirectBooking(input: CreateBookingInput): Promise<CreateBookingResult> {
  return call<CreateBookingResult>('createDirectBooking', input);
}

/** Istruzioni per la caparra: il token del link è la chiave, senza account. */
export function getDepositPayment(bookingId: string, token: string): Promise<DepositPaymentData> {
  return call<DepositPaymentData>('getDepositPayment', { bookingId, token });
}
