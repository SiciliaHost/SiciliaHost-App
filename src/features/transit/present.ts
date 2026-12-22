// Dai dati alle parole e alla mappa: funzioni pure, provate senza schermate.
import type { RouteMapData, StopMapData } from '@/ui';

import { lineColor, roundMeters, type NearestStop, type Relative, type ShownDeparture } from './logic';
import type { TransitTranslate } from './useT';
import type { Departure, DepartureOption, Destination, LatLng, Origin } from './types';

/** «Bus 101», «Tram 3», «Treno R». */
export function lineName(option: DepartureOption, t: TransitTranslate): string {
  return t('list.line', { kind: t(`list.${option.route.type}`), line: option.route.shortName });
}

export const headsignText = (option: DepartureOption, t: TransitTranslate): string =>
  option.headsign ? t('list.toward', { headsign: option.headsign }) : '';

/** «tra 5 min» (corto) o «tra 5 minuti» (per i lettori di schermo, con il plurale della lingua). */
export function relativeText(relative: Relative, t: TransitTranslate, long = false): string {
  if (relative === null) return '';
  if (relative.kind === 'now') return t(long ? 'time.nowLong' : 'time.now');
  return t(long ? 'time.inLong' : 'time.in', { minutes: relative.minutes });
}

/** «+5 min» (corto), «5 minuti di ritardo» (lungo), «in orario»; niente se l'orario è solo programmato. */
export function delayText(delay: ShownDeparture['delay'], t: TransitTranslate, long = false): string {
  if (delay === null) return '';
  if (delay.kind === 'onTime') return t(long ? 'time.onTimeLong' : 'time.onTime');
  return t(long ? 'time.lateLong' : 'time.late', { minutes: delay.minutes });
}

/** L'etichetta di un orario per i lettori di schermo (con il ritardo, se è noto). */
export function departureLabel(option: DepartureOption, departure: Departure, relative: Relative, t: TransitTranslate, delay: ShownDeparture['delay'] = null): string {
  const values = { line: lineName(option, t), headsign: headsignText(option, t), time: departure.time };
  const when = [relativeText(relative, t, true), delayText(delay, t, true), departure.estimated ? t('list.estimated') : ''].filter(Boolean).join(', ');
  return when ? t('time.departureLabel', { ...values, relative: when }) : t('time.departureLabelFar', values);
}

export const walkText = (meters: number, minutes: number, t: TransitTranslate): string => t('list.walk', { minutes, meters: roundMeters(meters) });

/** I dati che la mappa deve ricevere per scorrere alla fermata e disegnare il percorso. */
export function buildRouteMap(args: {
  option: DepartureOption;
  origin: Origin | null;
  originLabel: string;
  destination: Destination;
  animate: boolean;
  attribution?: string;
}): RouteMapData {
  const { option, origin, originLabel, destination, animate, attribution } = args;
  const place = (p: LatLng & { name: string }) => ({ name: p.name, lat: p.lat, lng: p.lng });
  return {
    origin: origin?.point,
    originLabel,
    stop: place(option.stop),
    toStop: option.toStop ? place(option.toStop) : undefined,
    destination: place(destination),
    path: option.path,
    color: lineColor(option.route.color),
    rail: option.route.type !== 'bus',
    animate,
    attribution,
  };
}

/** La fermata più vicina e chi guarda: `interactive` false per l'anteprima nell'elenco. */
export function buildStopMap(nearest: NearestStop, origin: Origin, originLabel: string, interactive: boolean): StopMapData {
  const { stop, route } = nearest.option;
  return {
    origin: origin.point,
    originLabel,
    stop: { name: stop.name, lat: stop.lat, lng: stop.lng },
    color: lineColor(route.color),
    rail: route.type !== 'bus',
    interactive,
  };
}
