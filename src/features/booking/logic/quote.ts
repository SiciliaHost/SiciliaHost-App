// Anteprima del prezzo, SOLO indicativa: l'importo che vale lo calcola il server all'invio (e il
// codice promo lo verifica solo lui). Stessi conti di BookingWidget del sito.
import type { PropertyDetail } from '@/site/api';
import { DEPOSIT_PERCENT } from '@/site/bookingPolicy';
import { previewStayPrice, type NightsLine } from '@/site/pricePreview';

import { isCompleteRange, type DateRange } from './stay';

export interface QuoteLine extends NightsLine {
  amount: number;
}

export interface Quote {
  lines: QuoteLine[];
  cleaningFee: number;
  total: number;
  deposit: number;
}

const cents = (value: number) => Math.round(value * 100) / 100;

export function quoteStay(property: PropertyDetail, range: DateRange, guests: number): Quote | null {
  if (!isCompleteRange(range)) return null;
  const preview = previewStayPrice(range.checkIn, range.checkOut, property.basePricePerNight, property.cleaningFee, property.seasonalRates, {
    guests,
    guestSurcharges: property.guestSurcharges,
    promotions: property.promotions,
  });
  return {
    lines: preview.nightLines.map((line) => ({ ...line, amount: cents(line.nights * line.rate) })),
    cleaningFee: preview.cleaningFee,
    total: preview.total,
    deposit: Math.round(preview.total * DEPOSIT_PERCENT) / 100,
  };
}
