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

/** Non lancia: false se il telefono non ha nulla che apra il link. */
export async function openUrl(url: string): Promise<boolean> {
  try {
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}

export async function openInMaps(target: MapTarget, os: string = Platform.OS): Promise<boolean> {
  if (await openUrl(nativeMapUrl(os, target))) return true;
  return openUrl(mapsUrl({ coordinates: target.coordinates, address: target.address ?? target.name ?? '' }));
}
