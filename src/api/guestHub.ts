// Guest Hub aperto con codice o link («il link è l'accesso»). Tutto sull'app «guest-hub».
// Nessun dato del Guest Hub va salvato sul telefono.
import { signInWithCustomToken } from 'firebase/auth';

import type { GuestHubData } from '@/site/firebaseTypes';

import { call } from './callables';
import { toApiError } from './errors';
import { GUEST_HUB_APP_NAME, guestHubAuth } from './firebase';

export function exchangeGuestHubCode(code: string): Promise<{ customToken: string }> {
  return call<{ customToken: string }>('exchangeGuestHubCode', { code }, GUEST_HUB_APP_NAME);
}

export async function signInToGuestHub(customToken: string): Promise<void> {
  try {
    await signInWithCustomToken(guestHubAuth(), customToken);
  } catch (error) {
    throw toApiError(error);
  }
}

/** Senza argomenti: il server legge prenotazione e casa dal token, non si può chiedere d'altri. */
export function getGuestHubData(): Promise<GuestHubData> {
  return call<GuestHubData>('getGuestHubData', undefined, GUEST_HUB_APP_NAME);
}

export class GuestHubNotFoundError extends Error {
  constructor() {
    super('Invalid or expired guest hub code');
    this.name = 'GuestHubNotFoundError';
  }
}

/** Scambia il codice, accede e legge l'hub (come site/src/lib/guestHubSession.ts). */
export async function loadGuestHub(code: string): Promise<GuestHubData> {
  let customToken: string;
  try {
    ({ customToken } = await exchangeGuestHubCode(code));
  } catch (error) {
    // Solo «not-found» vuol dire codice inesistente: una rete assente non va mostrata così.
    if (toApiError(error).code === 'functions/not-found') throw new GuestHubNotFoundError();
    throw error;
  }
  await signInToGuestHub(customToken);
  return getGuestHubData();
}
