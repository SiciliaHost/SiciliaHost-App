// La risposta della callable arriva da fuori: si legge con prudenza. Ciò che non torna (una
// fermata senza coordinate, un orario non numerico) si scarta, il resto si tiene; se manca
// l'ossatura della risposta è un errore generico, non una schermata mezza vuota.
import { ApiError } from '@/api/errors';

import { isPublishedStale } from './logic';
import type { ArrivalStop, Departure, DepartureOption, DeparturesResponse, FeedInfo, OperatorNotice, TransitRoute, TransitSource, TransitStop } from './types';

type Raw = Record<string, unknown>;

const isObject = (value: unknown): value is Raw => typeof value === 'object' && value !== null && !Array.isArray(value);
const text = (value: unknown): string | null => (typeof value === 'string' && value.trim() !== '' ? value : null);
const finite = (value: unknown): number | null => (typeof value === 'number' && Number.isFinite(value) ? value : null);
const HH_MM = /^\d{1,2}:\d{2}$/;

function parseStop(raw: unknown): TransitStop | null {
  if (!isObject(raw)) return null;
  const id = text(raw.id);
  const name = text(raw.name);
  const lat = finite(raw.lat);
  const lng = finite(raw.lng);
  const walkMeters = finite(raw.walkMeters);
  if (id === null || name === null || lat === null || lng === null || walkMeters === null || walkMeters < 0) return null;
  return { id, name, lat, lng, walkMeters };
}

function parseArrivalStop(raw: unknown): ArrivalStop | undefined {
  const stop = parseStop(raw);
  const arrival = isObject(raw) ? text(raw.arrival) : null;
  return stop && arrival && HH_MM.test(arrival) ? { ...stop, arrival } : undefined;
}

function parseRoute(raw: unknown): TransitRoute | null {
  if (!isObject(raw)) return null;
  const id = text(raw.id);
  const shortName = text(raw.shortName);
  if (id === null || shortName === null) return null;
  return {
    id,
    shortName,
    longName: text(raw.longName) ?? '',
    type: raw.type === 'tram' || raw.type === 'train' ? raw.type : 'bus',
    color: text(raw.color) ?? undefined,
  };
}

function parseDeparture(raw: unknown): Departure | null {
  if (!isObject(raw)) return null;
  const time = text(raw.time);
  const epochMs = finite(raw.epochMs);
  const tripId = text(raw.tripId);
  if (time === null || !HH_MM.test(time) || epochMs === null || tripId === null) return null;
  const delayMin = finite(raw.delayMin);
  return {
    time,
    epochMs,
    tripId,
    ...(raw.realtime === true && delayMin !== null ? { delayMin, realtime: true } : {}),
    ...(raw.estimated === true ? { estimated: true } : {}),
  };
}

/** Avvisi dell'operatore: testo obbligatorio, link solo https (si apre fuori dall'app). */
function parseNotices(raw: unknown): OperatorNotice[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const notices: OperatorNotice[] = [];
  for (const item of raw) {
    if (!isObject(item)) continue;
    const noticeText = text(item.text);
    if (noticeText === null) continue;
    const href = text(item.href);
    notices.push({ text: noticeText, ...(href && /^https:\/\/[^\s]+$/i.test(href) ? { href } : {}) });
  }
  return notices.length > 0 ? notices : undefined;
}

function parsePath(raw: unknown): [number, number][] {
  if (!Array.isArray(raw)) return [];
  const points: [number, number][] = [];
  for (const item of raw) {
    if (!Array.isArray(item)) continue;
    const lat = finite(item[0]);
    const lng = finite(item[1]);
    if (lat !== null && lng !== null) points.push([lat, lng]);
  }
  // Una linea ha almeno due punti: con meno non c'è nulla da disegnare.
  return points.length >= 2 ? points : [];
}

/** Fonte dell'opzione; una sconosciuta (o assente) vale AMAT, come i backend più vecchi. */
function parseSource(raw: unknown): TransitSource {
  return raw === 'trenitalia' || raw === 'here' ? raw : 'amat';
}

function parseOption(raw: unknown): DepartureOption | null {
  if (!isObject(raw)) return null;
  const stop = parseStop(raw.stop);
  const route = parseRoute(raw.route);
  if (!stop || !route) return null;
  const departures = (Array.isArray(raw.departures) ? raw.departures : [])
    .map(parseDeparture)
    .filter((departure): departure is Departure => departure !== null)
    .sort((a, b) => a.epochMs - b.epochMs);
  return {
    source: parseSource(raw.source),
    stop,
    route,
    headsign: text(raw.headsign) ?? route.longName,
    departures,
    toStop: parseArrivalStop(raw.toStop),
    path: parsePath(raw.path),
    ...(parseNotices(raw.attributions) ? { attributions: parseNotices(raw.attributions) } : {}),
  };
}

function parseFeed(raw: unknown, now: number): FeedInfo | null {
  if (!isObject(raw)) return null;
  const publishedAt = text(raw.publishedAt) ?? undefined;
  return {
    version: text(raw.version) ?? '',
    validFrom: text(raw.validFrom) ?? '',
    validTo: text(raw.validTo) ?? '',
    // Senza un «no» esplicito non ci si fida del calendario.
    expired: raw.expired !== false,
    publishedAt,
    // `stale` può mancare (backend più vecchio): si calcola dalla data, e senza data è falso.
    stale: typeof raw.stale === 'boolean' ? raw.stale : isPublishedStale(publishedAt, now),
  };
}

export function parseDeparturesResponse(raw: unknown, now: number = Date.now()): DeparturesResponse {
  if (!isObject(raw) || !Array.isArray(raw.options)) throw new ApiError('generic');
  const feeds = isObject(raw.feeds)
    ? {
        amat: parseFeed(raw.feeds.amat, now) ?? undefined,
        trenitalia: parseFeed(raw.feeds.trenitalia, now) ?? undefined,
        here: parseFeed(raw.feeds.here, now) ?? undefined,
      }
    : undefined;
  const feed = parseFeed(raw.feed, now) ?? feeds?.amat;
  if (!feed) throw new ApiError('generic');
  return {
    feed,
    ...(feeds ? { feeds } : {}),
    options: raw.options.map(parseOption).filter((option): option is DepartureOption => option !== null),
    attribution: text(raw.attribution) ?? 'AMAT Palermo / Comune di Palermo',
  };
}
