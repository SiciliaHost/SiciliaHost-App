// File copiato dal sito (SiciliaHost, ref 5d265c80c123b154929700e92fc90c6b93549b29): site/src/lib/cardPrice.ts
// NON modificare a mano: si rigenera con `npm run sync:site`.
import type { PublicProperty } from './api';
import { applyPromotions, guestSurcharge } from './pricePreview';

export interface CardPrice {
  price: number;
  // Present only when a promotion lowered the price: the struck-through value.
  original?: number;
}

// The "from" nightly price on cards, map pins and the booking bar: base + the extra for the
// searched guest count, after the promotions that cover `onDate` (the searched check-in or today).
export function cardNightlyPrice(
  property: Pick<PublicProperty, 'basePricePerNight' | 'guestSurcharges' | 'promotions'>,
  guests: number | undefined,
  onDate: string
): CardPrice {
  const gross = Math.round((property.basePricePerNight + guestSurcharge(guests, property.guestSurcharges)) * 100) / 100;
  const price = applyPromotions(gross, onDate, property.promotions);
  return price < gross ? { price, original: gross } : { price };
}
