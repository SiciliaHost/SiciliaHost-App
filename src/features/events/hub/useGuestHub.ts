// I due modi di aprire il Guest Hub. I dati restano nello stato della schermata: sul telefono
// non si salva nulla oltre alla sessione Firebase.
import { getMyGuestHubData, GuestHubNotFoundError, loadGuestHub } from '@/api';

import { useAsync } from '../useAsync';

/** Con codice o link: «il link è l'accesso», sulla sessione a parte «guest-hub». */
export function useGuestHub(code: string) {
  const clean = code.trim();
  return useAsync(
    () => (clean ? loadGuestHub(clean) : Promise.reject(new GuestHubNotFoundError())),
    `guest:${clean}`
  );
}

/** Un soggiorno del mio account. `uid` nella chiave: cambiando utente si ricarica. */
export function useMyGuestHub(bookingId: string, uid: string) {
  return useAsync(() => getMyGuestHubData(bookingId), `mine:${uid}:${bookingId}`);
}
