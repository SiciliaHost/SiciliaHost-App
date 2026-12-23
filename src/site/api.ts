// File copiato dal sito (SiciliaHost, ref 7bdfba1f7e0a926d9aef31ce81ba07feb85aa751): site/src/lib/api.ts (solo i tipi)
// NON modificare a mano: si rigenera con `npm run sync:site`.

import type { AmenityKey, CheckinType, EventArticleLocale, EventGenre, MultilingualText, NearbyType, ParkingType, RuleValue, ServiceCategory, SleepingRoom } from './types';

export interface CancellationPolicy {
  freeUntilDaysBefore: number;
}

export interface PublicService {
  key: string; // catalog key or 'custom'
  category: ServiceCategory;
  name?: MultilingualText; // custom services only
  paid?: true;
  note?: MultilingualText;
}

export interface PublicHost {
  name?: string;
  languages?: string[];
  canContact: boolean; // the contact form can work (an email is on file)
  phone?: string; // only present when the host chose to show it
  whatsapp?: true;
  email?: string; // only present when the host chose to show it
}

export interface PublicPromotion {
  startDate: string;
  endDate: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
}

export interface PublicProperty {
  id: string;
  title: MultilingualText;
  description: MultilingualText;
  zone: string;
  basePricePerNight: number;
  guestSurcharges?: Record<string, number>;
  promotions?: PublicPromotion[];
  cleaningFee: number;
  depositPercentage: number;
  cancellationPolicy: CancellationPolicy;
  requiresManualConfirmation: boolean;
  photos: string[];
  amenities: AmenityKey[];
  // Exact position of the house, when the host has set it; otherwise only the approximate area.
  coordinates?: { lat: number; lng: number };
  // Centre of the approximate-area circle (fallback when there are no exact coordinates).
  publicArea?: { lat: number; lng: number };
  areaRadiusM: number;
  cin?: string;
  // House facts: each one is omitted when the property has no value on file.
  maxGuests?: number;
  bedrooms?: number;
  bathrooms?: number;
  beds?: number;
  checkInTime?: string;
  checkOutTime?: string;
  sizeSqm?: number;
  sleepingArrangements?: SleepingRoom[];
  // Rich detail content: each block is omitted when the host has not filled it in.
  services?: PublicService[];
  rules?: {
    pets?: RuleValue;
    smoking?: RuleValue;
    parties?: RuleValue;
    children?: RuleValue;
    quietHours?: string;
    minAge?: number;
    note?: MultilingualText;
  };
  access?: {
    floor?: number;
    elevator?: boolean;
    stepFree?: boolean;
    parking?: ParkingType;
    parkingNote?: MultilingualText;
    checkInType?: CheckinType;
    checkInNote?: MultilingualText;
  };
  fees?: { touristTax?: { perPersonPerNight: number; maxNights?: number; exemptUnderAge?: number } };
  nearby?: { type: NearbyType; name?: MultilingualText; minutes: number; mode: 'walk' | 'car' }[];
  transportNote?: MultilingualText;
  host?: PublicHost;
}

export interface SeasonalRate {
  startDate: string;
  endDate: string;
  pricePerNight: number;
}

export interface PropertyDetail extends PublicProperty {
  seasonalRates: SeasonalRate[];
}

export interface SearchParams {
  zone?: string;
  checkIn?: string;
  checkOut?: string;
  guests?: number;
}

// Taken nights, half-open: `end` is the check-out morning, free to be someone else's check-in.
export interface BlockedNights {
  start: string;
  end: string;
}

export interface PublicEvent {
  id: string;
  title: MultilingualText;
  description: MultilingualText;
  venueName: string;
  address: string;
  coordinates?: { lat: number; lng: number };
  startAt: number;
  endAt: number;
  genres: EventGenre[];
  posterUrl?: string;
  /** The poster comes from an Instagram post: "Foto: @username" with a link to the post. */
  posterCredit?: { label: string; url: string };
  accentColor?: string;
  ticketUrl?: string;
  priceInfo?: string;
  openingHours?: string;
  /** Languages with their own article ('it' first when present). Absent on the old backend. */
  articleLocales?: (keyof MultilingualText)[];
  performers?: string[];
  /** @deprecated The old list endpoint still sends the whole article; the new one only the detail does. */
  article?: Partial<Record<keyof MultilingualText, EventArticleLocale>>;
  updatedAt?: number;
}

export interface PublicEventDetail extends PublicEvent {
  articleSources?: { url: string; title: string }[];
  /** This event is a copy of another published one: the page redirects there. */
  duplicateOf?: string;
}

export interface EventProposal {
  title: string;
  description: string;
  venueName: string;
  address: string;
  date: string; // YYYY-MM-DD, Rome local
  startTime: string; // HH:mm
  endTime?: string;
  genres: string[];
  ticketUrl?: string;
  priceInfo?: string;
  organizerName: string;
  email: string;
  posterBase64?: string;
  website?: string; // honeypot, always empty for real visitors
}

export type EventProposalResult = { ok: true; posterStored: boolean } | { ok: false; error: string };

export interface HostMessagePayload {
  propertyId: string;
  name: string;
  email: string;
  message: string;
  language: string;
  checkIn?: string;
  checkOut?: string;
  guests?: number;
  website: string; // honeypot: always '' from the real form
}

export type HostMessageResult = { ok: true } | { ok: false; error: string };
