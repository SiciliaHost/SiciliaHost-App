// L'unica chiamata al backend. La posizione si arrotonda qui, un passo prima della rete, così
// nessun chiamante può mandarla più precisa. Niente log e niente salvataggio sul telefono.
import { call } from '@/api/callables';

import { roundPoint } from './logic';
import { parseDeparturesResponse } from './parse';
import type { DeparturesResponse, LatLng } from './types';

export const NEARBY_DEPARTURES = 'getNearbyDepartures';
export const SEARCH_RADIUS_M = 500;
export const MAX_OPTIONS = 6;

export async function fetchNearbyDepartures(from: LatLng, to: LatLng): Promise<DeparturesResponse> {
  const raw = await call<unknown>(NEARBY_DEPARTURES, {
    from: roundPoint(from),
    to: roundPoint(to),
    radiusM: SEARCH_RADIUS_M,
    limit: MAX_OPTIONS,
  });
  return parseDeparturesResponse(raw);
}
