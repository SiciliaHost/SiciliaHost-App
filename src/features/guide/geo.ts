// Distanze in linea d'aria, per dire «a 2,3 km dal centro». Funzioni pure.
import type { GuideOrigin, LatLng } from './model';

/** Quattro Canti: il «centro» di Palermo per le distanze. */
export const PALERMO_CENTER: GuideOrigin = { kind: 'center', coordinates: { lat: 38.11582, lng: 13.36146 } };

const EARTH_RADIUS_KM = 6371;
const rad = (degrees: number) => (degrees * Math.PI) / 180;

export function distanceKm(a: LatLng, b: LatLng): number {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** «350 m» sotto il chilometro (al decametro), «2,3 km» fino a 10 km, poi chilometri interi. */
export function formatDistance(km: number, locale: string): string {
  if (!Number.isFinite(km) || km < 0) return '';
  if (km < 1) return `${Math.max(10, Math.round((km * 1000) / 10) * 10)} m`;
  const digits = km < 10 ? 1 : 0;
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: digits, minimumFractionDigits: 0 }).format(km)} km`;
}

export function distanceLabel(place: LatLng, origin: GuideOrigin = PALERMO_CENTER, locale = 'it'): string {
  return formatDistance(distanceKm(origin.coordinates, place), locale);
}
