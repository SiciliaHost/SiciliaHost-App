// I link che arrivano dal server si aprono solo se hanno la forma attesa: mai uno schema
// qualunque. Per le mappe non si usa canOpenURL (su iOS vorrebbe LSApplicationQueriesSchemes):
// si prova l'app di mappe e, se non si apre, Google Maps nel browser.
import { Linking, Platform } from 'react-native';

import { mapsUrl } from '@/site/mapsUrl';

export interface Place {
  coordinates?: { lat: number; lng: number };
  address?: string;
}

const matching = (value: string | null | undefined, pattern: RegExp): string | null =>
  value && pattern.test(value) ? value : null;

export const safePhoneUrl = (url: string | null | undefined) => matching(url, /^tel:\+?\d{3,}$/);
export const safeWhatsappUrl = (url: string | null | undefined) => matching(url, /^https:\/\/wa\.me\/\d{3,}$/);
export const safeWebUrl = (url: string | null | undefined) => matching(url, /^https?:\/\/[^\s]+$/i);

/** Numero scritto a mano («+39 000 000 0000») -> `tel:`; null se non sembra un numero. */
export function telUrlFromNumber(number: string): string | null {
  const digits = number.replace(/\D/g, '');
  if (digits.length < 5) return null;
  return `tel:${number.trim().startsWith('+') ? '+' : ''}${digits}`;
}

export function nativeMapUrl(os: string, { coordinates, address }: Place): string {
  const query = coordinates ? `${coordinates.lat},${coordinates.lng}` : encodeURIComponent(address ?? '');
  if (os === 'ios') return `https://maps.apple.com/?q=${query}`;
  return `geo:${coordinates ? query : '0,0'}?q=${query}`;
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

export async function openMaps(place: Place, os: string = Platform.OS): Promise<boolean> {
  if (await openUrl(nativeMapUrl(os, place))) return true;
  return openUrl(mapsUrl({ coordinates: place.coordinates, address: place.address ?? '' }));
}
