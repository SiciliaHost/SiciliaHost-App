// Distanze in linea d'aria. Non sono tempi di viaggio e non vanno presentate come tali: il tempo in
// auto lo calcola l'app Mappe (pulsante «Apri in Mappe»).
import type { Coord } from './sources';

const EARTH_RADIUS_KM = 6371.0088;
const toRad = (deg: number) => (deg * Math.PI) / 180;

/** Distanza ortodromica (haversine) in km tra due punti. */
export function straightKm(a: Coord, b: Coord): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

/** Palermo (centro). Fonte: it.wikipedia.org/wiki/Palermo, coordinate 38°06′56″N 13°21′41″E. */
export const PALERMO: Coord = { lat: 38.1156, lng: 13.3614 };

export const straightKmFromPalermo = (to: Coord) => straightKm(PALERMO, to);

/** Arrotonda per mostrare «~12 km»: sotto i 10 km al km intero, sopra a 5 km. */
export function roundKm(km: number): number {
  return km < 10 ? Math.max(1, Math.round(km)) : Math.round(km / 5) * 5;
}
