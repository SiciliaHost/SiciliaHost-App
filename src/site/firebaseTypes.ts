// File copiato dal sito (SiciliaHost, ref 7bdfba1f7e0a926d9aef31ce81ba07feb85aa751): site/src/lib/firebase.ts (solo i tipi)
// NON modificare a mano: si rigenera con `npm run sync:site`.

import type { MultilingualText } from './types';
import type { ShuttleRequest, ShuttleTripInput } from './shuttle';
import type { PublicEvent } from './api';
import type { HostContact } from './messaging';

export interface CreateBookingInput {
  propertyId: string;
  checkIn: string;
  checkOut: string;
  guestEmail: string;
  guestName: string;
  language: 'it' | 'en' | 'fr' | 'pl';
  promotionCode?: string;
  guests?: number;
  // Navetta facoltativa: fuori dal totale, si paga all'autista (lib/shuttle.ts).
  shuttle?: { trips: ShuttleTripInput[] };
}

export interface StayPriceBreakdown {
  nights: number;
  nightlySubtotal: number;
  cleaningFee: number;
  discount: number;
  total: number;
  depositAmount: number;
  balanceDueOnSite: number;
  nightlyOriginalSubtotal?: number;
  guests?: number;
  guestSurchargeTotal?: number;
  autoDiscount?: number;
}

export interface CreateBookingResult {
  bookingId: string;
  status: 'pending_payment' | 'awaiting_confirmation';
  // Apre /pagamento/{bookingId}?t=… con le istruzioni per la caparra (solo pending_payment).
  paymentToken: string | null;
  priceBreakdown: StayPriceBreakdown;
}

// Pagina delle istruzioni per la caparra (/pagamento/{bookingId}?t=…), senza account: il token del link
// è la chiave. Le istruzioni ci sono solo finché la caparra è attesa.
export interface DepositInstructions {
  amount: number;
  reference: string;
  bank: { accountHolder: string; iban: string; bic: string | null; bankName: string | null } | null;
  paypalMeUrl: string | null;
}

export interface DepositPaymentData {
  status: 'pending_payment' | 'awaiting_confirmation' | 'confirmed' | 'cancelled' | 'conflict';
  propertyName: MultilingualText;
  checkIn: string;
  checkOut: string;
  guests: number | null;
  total: number | null;
  depositAmount: number;
  depositPercent: number;
  freeCancellationDays: number;
  depositDueAt: number | null;
  shuttle?: ShuttleRequest | null; // Functions vecchie: assente
  instructions: DepositInstructions | null;
}

export interface GuestHubData {
  booking: { checkIn: string; checkOut: string; language?: string };
  property: {
    title: MultilingualText;
    description: MultilingualText;
    zone: string;
    // Present only for a confirmed booking.
    address?: string;
    coordinates?: { lat: number; lng: number };
    wifiInfo?: { ssid: string; password: string };
    houseRules?: MultilingualText;
    managerContact?: { name: string; phone: string };
    localTips?: MultilingualText;
    departureChecklist?: MultilingualText;
  };
  eventsDuringStay: PublicEvent[];
  // Telefono e WhatsApp del proprietario: solo per una prenotazione confermata.
  hostContact?: HostContact;
}

// --- Account callables (signed-in visitor, default app) -------------------------------------

export type AppLanguage = 'it' | 'en' | 'fr' | 'pl';

export interface MyBooking {
  id: string;
  propertyId: string;
  property: { title: MultilingualText; zone: string; coverPhoto?: string };
  checkIn: string;
  checkOut: string;
  status: 'pending_payment' | 'awaiting_confirmation' | 'confirmed' | 'conflict' | 'cancelled';
  // Only for a confirmed booking.
  guestHubCode?: string;
  // Soggiorno importato da Airbnb/Booking: niente messaggio all'host legato alla prenotazione.
  imported?: boolean;
}

// --- Messaggistica interna ospite ↔ host (2026-11-03) ---


export interface StartConversationInput {
  propertyId: string;
  text: string;
  checkIn?: string;
  checkOut?: string;
  guests?: number;
  bookingId?: string;
  language?: string;
  guestName?: string;
}
