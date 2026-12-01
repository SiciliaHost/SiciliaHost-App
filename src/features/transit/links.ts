// Ripiego quando gli orari AMAT non ci sono, sono scaduti o hanno più di due mesi: Google Maps in
// modalità mezzi pubblici verso la meta (non Apple Maps: regola del titolare). L'origine si
// manda solo se l'utente ha dato la posizione; senza, Google Maps parte da dove si trova.
// Funzioni pure per gli indirizzi; `openTransitDirections` non lancia mai.
import { Platform } from 'react-native';

import { openUrl } from '@/features/guide/links';

import type { LatLng } from './types';

const point = ({ lat, lng }: LatLng) => `${lat},${lng}`;

/** Il link universale: apre l'app Google Maps se c'è (Android), altrimenti il browser. */
export function googleTransitUrl(destination: LatLng, origin?: LatLng | null): string {
  const from = origin ? `&origin=${point(origin)}` : '';
  return `https://www.google.com/maps/dir/?api=1${from}&destination=${point(destination)}&travelmode=transit`;
}

/** Lo schema dell'app Google Maps su iOS: se l'app non c'è, l'apertura fallisce e si ripiega sul browser. */
export function googleMapsAppUrl(destination: LatLng, origin?: LatLng | null): string {
  const from = origin ? `&saddr=${point(origin)}` : '';
  return `comgooglemaps://?daddr=${point(destination)}${from}&directionsmode=transit`;
}

/** false se il telefono non ha nulla che apra il link. */
export async function openTransitDirections(destination: LatLng, origin?: LatLng | null, os: string = Platform.OS): Promise<boolean> {
  if (os === 'ios' && (await openUrl(googleMapsAppUrl(destination, origin)))) return true;
  return openUrl(googleTransitUrl(destination, origin));
}
