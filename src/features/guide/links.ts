// Aprire mappe, telefono e siti ufficiali. Solo forme note: mai uno schema qualunque.
import { Linking, Platform } from 'react-native';

import { mapsUrl } from '@/site/mapsUrl';

import type { LatLng } from './model';

export interface MapTarget {
  name?: string;
  coordinates?: LatLng;
  address?: string;
}

const WEB_URL = /^https:\/\/[^\s]+$/i;

export const safeWebUrl = (url: string | null | undefined): string | null => (url && WEB_URL.test(url) ? url : null);

/** Cifre e un «+» iniziale; null se non può essere un numero (almeno 3 cifre: 112, 113, 1530…). */
export function telUrl(number: string): string | null {
  const digits = number.replace(/\D/g, '');
  if (digits.length < 3) return null;
  return `tel:${number.trim().startsWith('+') ? '+' : ''}${digits}`;
}

export function nativeMapUrl(os: string, { name, coordinates, address }: MapTarget): string {
  if (coordinates) {
    const point = `${coordinates.lat},${coordinates.lng}`;
    const label = name ? encodeURIComponent(name) : '';
    if (os === 'ios') return `https://maps.apple.com/?ll=${point}&q=${label || point}`;
    return `geo:${point}?q=${point}${label ? `(${label})` : ''}`;
  }
  const query = encodeURIComponent(address ?? name ?? '');
  return os === 'ios' ? `https://maps.apple.com/?q=${query}` : `geo:0,0?q=${query}`;
}

const destinationQuery = ({ name, coordinates, address }: MapTarget) =>
  coordinates ? `${coordinates.lat},${coordinates.lng}` : (address ?? name ?? '');

/**
 * «Come arrivare» con i mezzi pubblici, calcolato dall'app di mappe (nessuna API di orari: gli orari
 * veri li hanno Mappe e i siti ufficiali). L'origine è la posizione di chi cerca. Su iOS Apple Maps
 * (`dirflg=r`), altrove Google Maps (`travelmode=transit`), che si apre nell'app se c'è.
 * Senza coordinate verificate si dà un indirizzo o un nome da cercare: mai coordinate inventate.
 */
export function transitUrl(os: string, target: MapTarget): string {
  const destination = encodeURIComponent(destinationQuery(target));
  if (os === 'ios') return `https://maps.apple.com/?daddr=${destination}&dirflg=r`;
  return `https://www.google.com/maps/dir/?api=1&destination=${destination}&travelmode=transit`;
}

/** Non lancia: false se il telefono non ha nulla che apra il link. */
export async function openUrl(url: string): Promise<boolean> {
  try {
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}

export const openTransit = (target: MapTarget, os: string = Platform.OS): Promise<boolean> => openUrl(transitUrl(os, target));

export async function openInMaps(target: MapTarget, os: string = Platform.OS): Promise<boolean> {
  if (await openUrl(nativeMapUrl(os, target))) return true;
  return openUrl(mapsUrl({ coordinates: target.coordinates, address: target.address ?? target.name ?? '' }));
}
