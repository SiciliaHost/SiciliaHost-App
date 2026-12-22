// L'indirizzo della mappa dell'app e il ripiego su Google Maps. Funzioni pure, niente di nativo:
// chi mette un pulsante «Mappa» importa solo questo file.
import type { Href } from 'expo-router';

import type { LatLng } from '@/ui';

export interface MapPlace extends LatLng {
  name: string;
  address?: string;
}

/** `/mappa?name=…&lat=…&lng=…[&address=…]`: il luogo sulla nostra mappa, senza uscire dall'app. */
export function placeMapHref({ name, address, lat, lng }: MapPlace): Href {
  return { pathname: '/mappa', params: { name, lat: String(lat), lng: String(lng), ...(address ? { address } : {}) } };
}

/** Per chi vuole la navigazione vocale. L'origine non si manda: Google Maps parte da dove si è. */
export const googleMapsUrl = ({ lat, lng }: LatLng): string => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
