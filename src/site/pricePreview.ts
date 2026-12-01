// File copiato dal sito (SiciliaHost, ref 5d265c80c123b154929700e92fc90c6b93549b29): site/src/lib/pricePreview.ts
// NON modificare a mano: si rigenera con `npm run sync:site`.
// site/src/lib/pricePreview.ts
import { PublicPromotion, SeasonalRate } from './api';

// Nights charged at one rate: a stay crossing a seasonal boundary or a promotion edge has one
// line per rate. `originalRate` is set only when a promotion lowered it (the struck-through price).
export interface NightsLine {
  nights: number;
  rate: number;
  originalRate?: number;
}

export interface StayPreview {
  nights: number;
  nightLines: NightsLine[];
  nightlySubtotal: number;
  // Same nights before the automatic promotions (with the guest surcharge).
  originalSubtotal: number;
  cleaningFee: number;
  total: number;
}

export interface PreviewOptions {
  guests?: number;
  guestSurcharges?: Record<string, number>;
  promotions?: PublicPromotion[];
}

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function resolveNightlyRate(dateStr: string, basePricePerNight: number, seasonalRates: SeasonalRate[]): number {
  const match = seasonalRates.find((rate) => dateStr >= rate.startDate && dateStr <= rate.endDate);
  return match ? match.pricePerNight : basePricePerNight;
}

// Mirrors functions/src/pricing/guestPricing.ts#surchargeFor (the capacity cap is the server's job).
export function guestSurcharge(guests: number | undefined, surcharges?: Record<string, number>): number {
  if (guests === undefined || !surcharges || !Number.isInteger(guests) || guests < 2) return 0;
  const value = surcharges[String(guests)];
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0;
}

// Mirrors functions/src/pricing/autoPromotions.ts#autoDiscountedRate: the best promotion wins,
// they never stack.
export function applyPromotions(rate: number, dateStr: string, promotions: PublicPromotion[] = []): number {
  let best = rate;
  for (const promo of promotions) {
    if (dateStr < promo.startDate || dateStr > promo.endDate) continue;
    const next =
      promo.discountType === 'percentage'
        ? round2(rate * (1 - promo.discountValue / 100))
        : Math.max(0, round2(rate - promo.discountValue));
    if (next < best) best = next;
  }
  return best;
}

// Preview only -- this is deliberately never the number that gets charged. The backend
// (functions/src/pricing/calculateStayPrice.ts) recalculates authoritatively at booking submit and
// is the only value that determines the deposit amount. This never applies a promo-CODE discount
// (discount verification must always happen server-side); automatic promotions are public and shown.
//
// Mirrors the backend's nightDateStrings UTC-stepping: checkIn/checkOut must be UTC-midnight
// instants (parsed from bare "YYYY-MM-DD" strings), or a client in a positive-UTC-offset
// timezone would silently compute the wrong number of nights.
export function previewStayPrice(
  checkIn: string,
  checkOut: string,
  basePricePerNight: number,
  cleaningFee: number,
  seasonalRates: SeasonalRate[],
  options: PreviewOptions = {}
): StayPreview {
  const checkInDate = new Date(checkIn);
  const checkOutDate = new Date(checkOut);
  const extra = guestSurcharge(options.guests, options.guestSurcharges);
  let nightlySubtotal = 0;
  let originalSubtotal = 0;
  let nights = 0;
  const nightLines: NightsLine[] = [];
  for (let t = checkInDate.getTime(); t < checkOutDate.getTime(); t += ONE_DAY_MS) {
    const dateStr = new Date(t).toISOString().slice(0, 10);
    const gross = round2(resolveNightlyRate(dateStr, basePricePerNight, seasonalRates) + extra);
    const rate = applyPromotions(gross, dateStr, options.promotions);
    const originalRate = rate < gross ? gross : undefined;
    nightlySubtotal += rate;
    originalSubtotal += gross;
    const line = nightLines.find((l) => l.rate === rate && l.originalRate === originalRate);
    if (line) line.nights += 1;
    else nightLines.push(originalRate === undefined ? { nights: 1, rate } : { nights: 1, rate, originalRate });
    nights += 1;
  }
  const total = round2(nightlySubtotal + cleaningFee);
  return {
    nights,
    nightLines,
    nightlySubtotal: round2(nightlySubtotal),
    originalSubtotal: round2(originalSubtotal),
    cleaningFee,
    total,
  };
}
