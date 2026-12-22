// L'unica chiamata al backend. La posizione si arrotonda qui, un passo prima della rete, così
// nessun chiamante può mandarla più precisa. Niente log e niente salvataggio sul telefono.
import { call } from '@/api/callables';

import { roundPoint } from './logic';
import { parseDeparturesResponse } from './parse';
import type { DeparturesResponse, LatLng } from './types';

export const NEARBY_DEPARTURES = 'getNearbyDepartures';
export const SEARCH_RADIUS_M = 500;
/** Il massimo che il backend accetta: si prova solo se vicino non parte nulla (la stazione dell'aeroporto è a ~600 m dal terminal). */
export const WIDE_RADIUS_M = 1000;
export const MAX_OPTIONS = 6;

const search = async (from: LatLng, to: LatLng, radiusM: number): Promise<DeparturesResponse> =>
  parseDeparturesResponse(await call<unknown>(NEARBY_DEPARTURES, { from: roundPoint(from), to: roundPoint(to), radiusM, limit: MAX_OPTIONS }));

export async function fetchNearbyDepartures(from: LatLng, to: LatLng): Promise<DeparturesResponse> {
  const near = await search(from, to, SEARCH_RADIUS_M);
  if (near.options.length > 0) return near;
  const wide = await search(from, to, WIDE_RADIUS_M).catch(() => near);
  return wide.options.length > 0 ? wide : near;
}
