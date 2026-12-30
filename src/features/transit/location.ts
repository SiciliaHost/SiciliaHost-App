// La posizione dell'utente, dietro un adattatore: nessun altro file importa `expo-location`
// (così `TransitButton` e chi lo monta non si portano dietro il modulo nativo).
// La posizione non si salva e non si scrive nei log: arriva, si arrotonda e passa oltre.
import * as Location from 'expo-location';

import { roundPoint } from './logic';
import type { LatLng } from './types';

export type PermissionState =
  /** Mai chiesto: si spiega il perché e poi si chiede. */
  | 'undetermined'
  | 'granted'
  /** Negato, ma il sistema chiederebbe ancora. */
  | 'denied'
  /** Negato per sempre: solo dalle Impostazioni. */
  | 'blocked';

export type LocationFailure = 'services-off' | 'timeout' | 'unavailable';

export class LocationError extends Error {
  readonly reason: LocationFailure;
  constructor(reason: LocationFailure) {
    super(reason);
    this.name = 'LocationError';
    this.reason = reason;
  }
}

const FIX_TIMEOUT_MS = 12_000;
const LAST_KNOWN_MAX_AGE_MS = 10 * 60_000;

function toState(response: Location.LocationPermissionResponse): PermissionState {
  if (response.granted) return 'granted';
  if (response.status === Location.PermissionStatus.UNDETERMINED) return 'undetermined';
  return response.canAskAgain ? 'denied' : 'blocked';
}

export async function readPermission(): Promise<PermissionState> {
  try {
    return toState(await Location.getForegroundPermissionsAsync());
  } catch {
    return 'blocked';
  }
}

export async function askPermission(): Promise<PermissionState> {
  try {
    return toState(await Location.requestForegroundPermissionsAsync());
  } catch {
    return 'blocked';
  }
}

/** Una posizione già arrotondata a 4 decimali. Lancia `LocationError`. */
export async function readPosition(): Promise<LatLng> {
  try {
    if (!(await Location.hasServicesEnabledAsync())) throw new LocationError('services-off');
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => reject(new LocationError('timeout')), FIX_TIMEOUT_MS);
    });
    try {
      // `High` accende anche il GPS. Con `Balanced` Android usa solo Wi-Fi e celle: dove non bastano non
      // arriva mai una posizione (visto sull'emulatore il 2026-12-22).
      // Niente finestra di Google sulla «precisione della posizione»: a chi la rifiuta expo-location nega anche il GPS.
      const fix = await Promise.race([Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High, mayShowUserSettingsDialog: false }), timeout]);
      return roundPoint({ lat: fix.coords.latitude, lng: fix.coords.longitude });
    } finally {
      clearTimeout(timer);
    }
  } catch (error) {
    if (error instanceof LocationError) {
      if (error.reason !== 'timeout') throw error;
      // Il GPS ci mette troppo (al chiuso): meglio l'ultima posizione nota, se recente.
      const last = await Location.getLastKnownPositionAsync({ maxAge: LAST_KNOWN_MAX_AGE_MS }).catch(() => null);
      if (last) return roundPoint({ lat: last.coords.latitude, lng: last.coords.longitude });
      throw error;
    }
    throw new LocationError('unavailable');
  }
}
