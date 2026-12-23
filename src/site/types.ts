// File copiato dal sito (SiciliaHost, ref 7bdfba1f7e0a926d9aef31ce81ba07feb85aa751): site/src/lib/types.ts
// NON modificare a mano: si rigenera con `npm run sync:site`.
// site/src/lib/types.ts
export const AMENITY_KEYS = [
  'wifi',
  'air_conditioning',
  'heating',
  'pool',
  'sea_view',
  'parking',
  'washing_machine',
  'dishwasher',
  'terrace_balcony',
  'workspace',
] as const;
export type AmenityKey = (typeof AMENITY_KEYS)[number];

export const SERVICE_CATEGORIES = [
  'kitchen',
  'bathroom',
  'bedroom',
  'climate',
  'entertainment',
  'outdoor',
  'work',
  'family',
  'safety',
] as const;
export type ServiceCategory = (typeof SERVICE_CATEGORIES)[number];

export type RuleValue = 'allowed' | 'not_allowed' | 'on_request';
export type ParkingType = 'none' | 'private' | 'street' | 'paid';
export type CheckinType = 'in_person' | 'keybox' | 'smart_lock';
export type NearbyType = 'sea' | 'center' | 'supermarket' | 'airport' | 'pharmacy' | 'restaurant' | 'bus_stop';

export const EVENT_GENRES = [
  'musica',
  'arte-cultura',
  'teatro-spettacolo',
  'sagre-tradizioni',
  'food-vino',
  'mercati',
  'famiglia',
  'sport-benessere',
  'vita-notturna',
] as const;
export type EventGenre = (typeof EVENT_GENRES)[number];

// One language of an event's long article (written server-side by enrichEvents).
export interface EventArticleLocale {
  summary: string;
  body: string[];
  performers?: string[];
  programme?: string[];
  venue?: string;
  gettingThere?: string;
  highlights?: string[];
  tips?: string[];
  faq?: { q: string; a: string }[];
}

export interface MultilingualText {
  it: string;
  en?: string;
  fr?: string;
  pl?: string;
}

export const BED_TYPES = ['double', 'queen', 'king', 'single', 'sofa_bed', 'bunk', 'crib'] as const;
export type BedType = (typeof BED_TYPES)[number];

export type RoomKind = 'bedroom' | 'living_room' | 'other';

export interface SleepingRoom {
  kind: RoomKind;
  beds: { type: BedType; count: number }[];
}
