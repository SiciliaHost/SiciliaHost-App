// Endpoint HTTP pubblici di sola lettura. Firme di site/src/lib/api.ts.
import type { BlockedNights, PropertyDetail, PublicEvent, PublicEventDetail, PublicProperty, SearchParams } from '@/site/api';
import type { EventGenre } from '@/site/types';

import { getJson, getJsonOrNull, queryString } from './http';

export function searchProperties(params: SearchParams): Promise<PublicProperty[]> {
  const { zone, checkIn, checkOut, guests } = params;
  return getJson<PublicProperty[]>(`/searchProperties${queryString({ zone, checkIn, checkOut, guests })}`);
}

export function getPropertyDetail(id: string): Promise<PropertyDetail | null> {
  return getJsonOrNull<PropertyDetail>(`/getPropertyDetail/${encodeURIComponent(id)}`);
}

export async function getPropertyAvailability(id: string): Promise<BlockedNights[]> {
  const body = await getJson<{ blocked?: BlockedNights[] }>(`/getPropertyAvailability/${encodeURIComponent(id)}`);
  return body.blocked ?? [];
}

export function listEvents(genre?: EventGenre): Promise<PublicEvent[]> {
  return getJson<PublicEvent[]>(`/listEvents${queryString({ genre })}`);
}

export function getEventDetail(id: string): Promise<PublicEventDetail | null> {
  return getJsonOrNull<PublicEventDetail>(`/getEventDetail/${encodeURIComponent(id)}`);
}
