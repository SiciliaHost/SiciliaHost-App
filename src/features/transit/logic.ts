// Calcoli puri della «prossima partenza»: minuti, ordine, camminata, colore della linea,
// arrotondamento della posizione. `now` si passa sempre da fuori (come in guide/hours.ts).
import { colors } from '@/theme';

import type { Departure, DepartureOption, DeparturesResponse, FeedInfo, LatLng, TransitSource } from './types';

/** Passo medio a piedi: serve a dire «a 4 min» e a capire se si fa in tempo. */
export const WALK_METERS_PER_MINUTE = 80;
/** Oltre questa soglia non si dice «tra X min», solo l'ora. */
export const RELATIVE_LIMIT_MINUTES = 90;
/** Quante partenze per linea si mostrano. */
export const DEPARTURES_PER_OPTION = 2;

/** 4 decimali (circa 11 m): la posizione esatta non lascia mai il telefono. */
export const roundCoordinate = (value: number): number => Math.round(value * 1e4) / 1e4;
export const roundPoint = ({ lat, lng }: LatLng): LatLng => ({ lat: roundCoordinate(lat), lng: roundCoordinate(lng) });

export const walkMinutes = (meters: number): number => Math.max(1, Math.ceil(meters / WALK_METERS_PER_MINUTE));

/** Minuti interi mancanti (per difetto: alle 14:30:40 una partenza delle 14:32 è «tra 1 min»). */
export const minutesUntil = (epochMs: number, now: number): number => Math.floor((epochMs - now) / 60_000);

export type Relative = { kind: 'now' } | { kind: 'in'; minutes: number } | null;

/** «ora» sotto il minuto, «tra N min» fino a 90 minuti, poi niente (basta l'orario). */
export function relativeTime(epochMs: number, now: number): Relative {
  const minutes = minutesUntil(epochMs, now);
  if (minutes < 1) return { kind: 'now' };
  return minutes <= RELATIVE_LIMIT_MINUTES ? { kind: 'in', minutes } : null;
}

/** Quando parte davvero: l'orario programmato più il ritardo, se è noto (tempo reale). */
export const effectiveEpoch = (departure: Departure): number =>
  departure.epochMs + (departure.realtime === true && Number.isFinite(departure.delayMin) ? (departure.delayMin as number) * 60_000 : 0);

export interface ShownDeparture {
  departure: Departure;
  /** «+N min» (> 0), «in orario» (0) o niente (orario solo programmato). */
  delay: { kind: 'late'; minutes: number } | { kind: 'onTime' } | null;
  relative: Relative;
  /** false se a piedi non si arriva in tempo alla fermata. */
  reachable: boolean;
}

export interface ShownOption {
  option: DepartureOption;
  walkMinutes: number;
  departures: ShownDeparture[];
}

/** Partenze future (le prime due) di una linea, con «tra X min» e se si fa in tempo. */
export function upcomingDepartures(option: DepartureOption, now: number): ShownDeparture[] {
  const walkMs = (option.stop.walkMeters / WALK_METERS_PER_MINUTE) * 60_000;
  return option.departures
    .map((departure) => ({ departure, at: effectiveEpoch(departure) }))
    .filter(({ at }) => at >= now)
    .sort((a, b) => a.at - b.at)
    .slice(0, DEPARTURES_PER_OPTION)
    .map(({ departure, at }) => ({
      departure,
      delay: delayOf(departure),
      relative: relativeTime(at, now),
      reachable: at - now >= walkMs,
    }));
}

function delayOf(departure: Departure): ShownDeparture['delay'] {
  if (departure.realtime !== true || !Number.isFinite(departure.delayMin)) return null;
  const minutes = Math.round(departure.delayMin as number);
  return minutes > 0 ? { kind: 'late', minutes } : { kind: 'onTime' };
}

/**
 * Le linee da mostrare adesso: senza più partenze escono; vengono prima quelle con una partenza che
 * si fa in tempo (la più vicina in alto), poi le altre; a parità la fermata più vicina.
 */
export function shownOptions(options: DepartureOption[], now: number): ShownOption[] {
  const shown = options
    .map((option) => ({ option, walkMinutes: walkMinutes(option.stop.walkMeters), departures: upcomingDepartures(option, now) }))
    .filter((item) => item.departures.length > 0);
  const key = (item: ShownOption) => {
    const catchable = item.departures.find((entry) => entry.reachable);
    return { group: catchable ? 0 : 1, epoch: effectiveEpoch((catchable ?? item.departures[0]).departure) };
  };
  return shown.sort((a, b) => {
    const [ka, kb] = [key(a), key(b)];
    return ka.group - kb.group || ka.epoch - kb.epoch || a.option.stop.walkMeters - b.option.stop.walkMeters;
  });
}

export interface NearestStop {
  /** Una delle linee che ci passano (la prossima a partire): dà fermata, colore e camminata. */
  option: DepartureOption;
  walkMinutes: number;
  /** Le linee dell'elenco che partono da lì, senza doppioni. */
  lines: DepartureOption[];
}

/** Tra le fermate dell'elenco (quelle da cui parte un mezzo per la meta), la più vicina a piedi. */
export function nearestStop(shown: ShownOption[]): NearestStop | null {
  if (shown.length === 0) return null;
  const nearest = shown.reduce((best, item) => (item.option.stop.walkMeters < best.option.stop.walkMeters ? item : best));
  const { option } = nearest;
  const lines = shown
    .map((item) => item.option)
    .filter((other) => other.source === option.source && other.stop.id === option.stop.id)
    .filter((other, index, all) => all.findIndex((candidate) => candidate.route.id === other.route.id) === index);
  return { option, walkMinutes: nearest.walkMinutes, lines };
}

// --- Colore della linea ------------------------------------------------------------------------

/** Colore della linea come `#rrggbb` in minuscolo; il GTFS lo dà senza «#». Altro: `null`. */
export function normalizeColor(raw: string | undefined | null): string | null {
  const match = typeof raw === 'string' ? /^#?([0-9a-f]{6})$/i.exec(raw.trim()) : null;
  return match ? `#${match[1].toLowerCase()}` : null;
}

/** Riserva quando il feed non dà un colore valido (o dà bianco/nero, che non si distinguono). */
export const FALLBACK_LINE_COLOR = colors.cielo;

export function lineColor(raw: string | undefined | null): string {
  const color = normalizeColor(raw);
  return color && color !== '#ffffff' && color !== '#000000' ? color : FALLBACK_LINE_COLOR;
}

function luminance(hex: string): number {
  const channel = (offset: number) => {
    const value = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

export function contrastRatio(a: string, b: string): number {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

/** Il testo (calce puro o ombra) che si legge meglio sul colore della linea. */
export function textOn(background: string): string {
  return contrastRatio(colors.calcePuro, background) >= contrastRatio(colors.ombra, background) ? colors.calcePuro : colors.ombra;
}

// --- Destinazione dai parametri della rotta ----------------------------------------------------

const first = (value: string | string[] | undefined): string | undefined => (Array.isArray(value) ? value[0] : value);

export function parseCoordinate(lat: string | string[] | undefined, lng: string | string[] | undefined): LatLng | null {
  const [la, ln] = [first(lat), first(lng)];
  if (!la || !ln) return null;
  const point = { lat: Number(la), lng: Number(ln) };
  const valid = Number.isFinite(point.lat) && Number.isFinite(point.lng) && Math.abs(point.lat) <= 90 && Math.abs(point.lng) <= 180;
  return valid ? point : null;
}

/** I parametri di `/guida/partenze`: `name`, `lat`, `lng`; facoltativi `fromName`, `fromLat`, `fromLng`. */
export function parseRouteParams(params: Record<string, string | string[] | undefined>) {
  const point = parseCoordinate(params.lat, params.lng);
  const name = first(params.name)?.trim();
  const destination = point ? { ...point, name: name || '' } : null;
  const fromPoint = parseCoordinate(params.fromLat, params.fromLng);
  const home = fromPoint ? { ...fromPoint, name: first(params.fromName)?.trim() ?? '' } : null;
  return { destination, home };
}

/** Metri «da dire»: al decametro (320 m, non 317 m). */
export const roundMeters = (meters: number): number => Math.max(10, Math.round(meters / 10) * 10);

// --- Validità degli orari ----------------------------------------------------------------------

/** Oggi a Roma come AAAA-MM-GG (Europe/Rome funziona anche su Hermes). */
export function romeDate(now: number): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(now));
}

/** Il giorno di `date` meno due mesi di calendario (il 31 aprile non esiste: ripiega sull'ultimo del mese). */
function twoMonthsBefore(date: string): string {
  const [year, month, day] = date.split('-').map(Number);
  const index = year * 12 + (month - 1) - 2;
  const y = Math.floor(index / 12);
  const m = (index % 12) + 1;
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return `${y}-${String(m).padStart(2, '0')}-${String(Math.min(day, last)).padStart(2, '0')}`;
}

/** Il file è stato aggiornato più di due mesi di calendario fa (ora di Roma). Data non valida: no. */
export function isPublishedStale(publishedAt: string | undefined, now: number): boolean {
  if (!publishedAt || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(publishedAt)) return false;
  return publishedAt < twoMonthsBefore(romeDate(now));
}

/** Un feed non è utilizzabile se è scaduto o troppo vecchio (anche se il backend non l'ha ancora segnato). */
export const feedUnusable = (feed: FeedInfo, now: number): boolean => feed.expired || feed.stale || isPublishedStale(feed.publishedAt, now);

/**
 * Il feed di una fonte. Per Trenitalia e HERE, senza informazioni, nessun motivo di scartarla: HERE in particolare
 * sostituisce AMAT quando gli orari del Comune sono scaduti, quindi non deve seguire lo stato di AMAT.
 */
export function feedOf(response: DeparturesResponse, source: TransitSource): FeedInfo | null {
  if (source === 'trenitalia') return response.feeds?.trenitalia ?? null;
  if (source === 'here') return response.feeds?.here ?? null;
  return response.feeds?.amat ?? response.feed;
}

/** Le opzioni di fonti valide: se non resta nulla si ripiega su Google Maps. */
export function usableOptions(response: DeparturesResponse, now: number): DepartureOption[] {
  return response.options.filter((option) => {
    const feed = feedOf(response, option.source);
    return feed === null || !feedUnusable(feed, now);
  });
}
