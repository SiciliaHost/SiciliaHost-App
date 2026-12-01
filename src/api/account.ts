// Callable dell'account (utente connesso con email verificata, app di default).
import type { AppLanguage, GuestHubData, MyBooking } from '@/site/firebaseTypes';

import { call } from './callables';

export async function listMyBookings(): Promise<MyBooking[]> {
  return (await call<{ bookings: MyBooking[] }>('listMyBookings')).bookings;
}

/** Guest Hub di un mio soggiorno confermato: nessun custom token, la sessione resta quella. */
export function getMyGuestHubData(bookingId: string): Promise<GuestHubData> {
  return call<GuestHubData>('getMyGuestHubData', { bookingId });
}

/** Collega all'account una prenotazione fatta altrove, con il suo codice Guest Hub. */
export async function redeemGuestHubCode(code: string): Promise<MyBooking> {
  return (await call<{ booking: MyBooking }>('redeemGuestHubCode', { code })).booking;
}

export function getMyProfile(): Promise<{ language: AppLanguage | null }> {
  return call<{ language: AppLanguage | null }>('getMyProfile');
}

export async function updateMyProfile(language: AppLanguage): Promise<void> {
  await call('updateMyProfile', { language });
}

/** Richiede un accesso recente (§9-bis della specifica per gli utenti Apple). */
export async function deleteMyAccount(): Promise<void> {
  await call('deleteMyAccount');
}
