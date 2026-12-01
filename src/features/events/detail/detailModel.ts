// Gli indirizzi e le fonti della pagina di un evento (come la pagina del sito).
import type { PublicEvent, PublicEventDetail } from '@/site/api';
import { eventPath } from '@/site/eventPage';
import type { MultilingualText } from '@/site/types';

export const SITE_URL = 'https://siciliahost.com';

export const eventPageUrl = (event: Pick<PublicEvent, 'id' | 'title'>, language: keyof MultilingualText) =>
  `${SITE_URL}/${language}${eventPath(event)}`;

/** Il file .ics lo genera il sito. */
export const calendarFileUrl = (id: string) => `${SITE_URL}/api/eventi/${encodeURIComponent(id)}/ics`;

export const eventLocation = (event: Pick<PublicEvent, 'venueName' | 'address'>) =>
  [event.venueName, event.address].filter(Boolean).join(', ') || 'Palermo';

export function directionsUrl(event: Pick<PublicEvent, 'venueName' | 'address' | 'coordinates'>): string {
  const destination = event.coordinates
    ? `${event.coordinates.lat},${event.coordinates.lng}`
    : encodeURIComponent(eventLocation(event));
  return `https://www.google.com/maps/dir/?api=1&destination=${destination}`;
}

export interface EventSource {
  url: string;
  title: string;
  host: string;
}

export function safeSources(event: Pick<PublicEventDetail, 'articleSources'>): EventSource[] {
  return (event.articleSources ?? []).flatMap(({ url, title }) => {
    const host = /^https:\/\/(?:www\.)?([^/?#\s]+)/i.exec(url)?.[1];
    return host ? [{ url, title: title || host, host }] : [];
  });
}

/** Il colore della locandina arriva dal server: si usa solo se è un esadecimale a sei cifre. */
export const ACCENT_FALLBACK = '#1C63C4';
export const accentOf = (color: string | undefined): string => (color && /^#[0-9a-f]{6}$/i.test(color) ? color : ACCENT_FALLBACK);

export function truncate(text: string, max: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1).trimEnd()}…`;
}
