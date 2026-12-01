// File copiato dal sito (SiciliaHost, ref 5d265c80c123b154929700e92fc90c6b93549b29): site/src/lib/eventPage.ts
// NON modificare a mano: si rigenera con `npm run sync:site`.
// site/src/lib/eventPage.ts
// Pure helpers of the event detail page: its URL, which article language to show, calendar
// links, the price as structured data, the houses near the venue and the related events.
import type { PublicEvent, PublicEventDetail, PublicProperty } from './api';
import type { EventArticleLocale, MultilingualText } from './types';

type Locale = keyof MultilingualText;
export const EVENT_LOCALES: Locale[] = ['it', 'en', 'fr', 'pl'];

// "Palermo Japan Week 2026" -> "palermo-japan-week-2026"; "Momenti di (in)felicità" ->
// "momenti-di-in-felicita-palermo". The city is appended when the title lacks it: it is the
// query people type ("eventi a Palermo").
export function eventSlug(title: string): string {
  const base = title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70)
    .replace(/-+$/, '');
  const slug = base || 'evento';
  return /(^|-)palermo(-|$)/.test(slug) ? slug : `${slug}-palermo`;
}

// The canonical path of an event, without the locale: /eventi/{id}/{slug}. The slug is cosmetic
// (the id finds the event); any other slug redirects here.
export function eventPath(event: Pick<PublicEvent, 'id' | 'title'>): string {
  return `/eventi/${encodeURIComponent(event.id)}/${eventSlug(event.title.it)}`;
}

/** The locales whose page has its own text: Italian always, the others once translated. */
export function eventLocales(event: Pick<PublicEvent, 'article' | 'articleLocales'>): Locale[] {
  // New list endpoint: the light event carries `articleLocales` instead of the whole article.
  if (event.articleLocales) {
    const own = event.articleLocales.filter((l) => l !== 'it' && EVENT_LOCALES.includes(l));
    return ['it', ...new Set(own)];
  }
  return EVENT_LOCALES.filter((l) => l === 'it' || Boolean(event.article?.[l]));
}

/** The article to show in `locale`, falling back to Italian; `own` is false for the fallback. */
export function eventArticle(event: Pick<PublicEventDetail, 'article'>, locale: Locale): { article?: EventArticleLocale; own: boolean } {
  const ownArticle = event.article?.[locale];
  if (ownArticle) return { article: ownArticle, own: true };
  return { article: event.article?.it, own: locale === 'it' };
}

export function isEventEnded(event: Pick<PublicEvent, 'endAt'>, nowMs: number): boolean {
  return event.endAt < nowMs;
}

// --- Calendar ---

const icsDate = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

export function googleCalendarUrl(input: { title: string; startAt: number; endAt: number; details: string; location: string }): string {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: input.title,
    dates: `${icsDate(input.startAt)}/${icsDate(input.endAt)}`,
    details: input.details,
    location: input.location,
    ctz: 'Europe/Rome',
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

// RFC 5545 text escaping and 75-octet line folding (by characters: good enough for these texts).
function icsText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}
function fold(line: string): string {
  const out: string[] = [];
  for (let i = 0; i < line.length; i += 73) out.push((i ? ' ' : '') + line.slice(i, i + 73));
  return out.join('\r\n');
}

export function buildIcs(input: { id: string; title: string; startAt: number; endAt: number; description: string; location: string; url: string; nowMs: number }): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SiciliaHost//Eventi//IT',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${icsText(input.id)}@siciliahost.com`,
    `DTSTAMP:${icsDate(input.nowMs)}`,
    `DTSTART:${icsDate(input.startAt)}`,
    `DTEND:${icsDate(input.endAt)}`,
    `SUMMARY:${icsText(input.title)}`,
    `DESCRIPTION:${icsText(input.description)}`,
    `LOCATION:${icsText(input.location)}`,
    `URL:${input.url}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.map(fold).join('\r\n') + '\r\n';
}

// --- Price (structured data only when the text really says it) ---

export function parsePrice(priceInfo: string | undefined): { free: true } | { free: false; price: number } | null {
  if (!priceInfo) return null;
  const text = priceInfo.toLowerCase();
  if (/\b(gratis|gratuit[oa]|ingresso libero|free|entrata libera|libero)\b/.test(text) && !/\d/.test(text)) return { free: true };
  const match = text.match(/(?:€|eur(?:o)?)\s*(\d{1,4}(?:[.,]\d{1,2})?)|(\d{1,4}(?:[.,]\d{1,2})?)\s*(?:€|eur(?:o)?)/);
  if (!match) return null;
  const price = Number((match[1] ?? match[2]).replace(',', '.'));
  return Number.isFinite(price) ? { free: false, price } : null;
}

// --- Address (structured data) ---

const TOWNS = ['Monreale', 'Cefalù', 'Bagheria', 'Mondello', 'Termini Imerese', 'Carini', 'Partinico', 'Isola delle Femmine', 'Terrasini', 'Castelbuono', 'Corleone', 'Ustica', 'Sferracavallo'];

export function addressParts(address: string): { postalCode?: string; locality: string } {
  const postalCode = address.match(/\b9\d{4}\b/)?.[0];
  const town = TOWNS.find((t) => address.toLowerCase().includes(t.toLowerCase()));
  // Mondello and Sferracavallo are districts of Palermo, not separate municipalities.
  const locality = town && town !== 'Mondello' && town !== 'Sferracavallo' ? town : 'Palermo';
  return postalCode ? { postalCode, locality } : { locality };
}

// --- Nearby houses ---

type LatLng = { lat: number; lng: number };

export function distanceKm(a: LatLng, b: LatLng): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** Up to `n` houses nearest to `point` (exact pin, else the centre of the public area), within `maxKm`. */
export function nearestProperties(properties: PublicProperty[], point: LatLng | undefined, n = 3, maxKm = 25): { property: PublicProperty; km?: number }[] {
  if (!point) return properties.slice(0, n).map((property) => ({ property }));
  return properties
    .map((property) => {
      const where = property.coordinates ?? property.publicArea;
      return { property, km: where ? distanceKm(point, where) : undefined };
    })
    .filter((x): x is { property: PublicProperty; km: number } => x.km !== undefined && x.km <= maxKm)
    .sort((a, b) => a.km - b.km)
    .slice(0, n);
}

const LONG_EVENT_DAYS = 7;
const romeDay = (ms: number) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date(ms));
// Calendar arithmetic on ISO dates at UTC noon: no DST surprise.
const addDays = (iso: string, days: number) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};
const daysBetween = (from: string, to: string) => Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86_400_000);

/**
 * ISO dates (Rome) of a stay for the event. Check-in on its first day, or today once it has
 * started. Up to 7 calendar days: check-out the day after its last day. Longer (exhibitions,
 * seasons): two nights from the check-in. Check-out is always after check-in.
 */
export function stayDatesFor(event: Pick<PublicEvent, 'startAt' | 'endAt'>, nowMs: number): { checkIn: string; checkOut: string } {
  const startDay = romeDay(event.startAt);
  const lastDay = romeDay(Math.max(event.endAt, event.startAt));
  const today = romeDay(nowMs);
  const checkIn = today > startDay ? today : startDay;
  const long = daysBetween(startDay, lastDay) + 1 > LONG_EVENT_DAYS;
  let checkOut = long ? addDays(checkIn, 2) : addDays(lastDay, 1);
  if (checkOut <= checkIn) checkOut = addDays(checkIn, 1);
  return { checkIn, checkOut };
}

// --- Related events ---

/** Other upcoming events: those sharing a genre first, then the soonest. */
export function relatedEvents(events: PublicEvent[], current: PublicEvent, n = 4): PublicEvent[] {
  const genres = new Set(current.genres);
  return events
    .filter((e) => e.id !== current.id)
    .map((e) => ({ e, shared: e.genres.some((g) => genres.has(g)) ? 0 : 1 }))
    .sort((a, b) => a.shared - b.shared || a.e.startAt - b.e.startAt)
    .slice(0, n)
    .map((x) => x.e);
}
