// Elenco dei risultati: prezzo della scheda, filtri del sito e pin della mappa.
import type { PublicProperty } from '@/api';
import type { AppLanguage } from '@/i18n';
import { cardNightlyPrice } from '@/site/cardPrice';
import { localizedText } from '@/site/localizedText';
import { matchesStayFilters, type StayFilters } from '@/site/stayFilters';
import type { MapPin } from '@/ui';

import type { Stay } from './params';

/** Il giorno su cui si calcola il «Da €…»: l'arrivo cercato, altrimenti oggi. */
export function priceDate(stay: Stay, today: string): string {
  return stay.checkIn || today;
}

export function filterProperties(
  properties: PublicProperty[],
  filters: StayFilters,
  guests: number | undefined,
  onDate: string
): PublicProperty[] {
  return properties.filter((property) =>
    matchesStayFilters(
      {
        price: cardNightlyPrice(property, guests, onDate).price,
        bedrooms: property.bedrooms,
        amenities: property.amenities,
      },
      filters
    )
  );
}

interface PinOptions {
  language: AppLanguage;
  guests?: number;
  onDate: string;
  priceLabel: (price: number) => string;
}

// Solo `publicArea`: il sito ripiega sulle coordinate esatte, l'app no (prima della
// prenotazione non si mostra mai il punto della casa). Chi non ha un'area resta in elenco.
export function buildPins(properties: PublicProperty[], { language, guests, onDate, priceLabel }: PinOptions): MapPin[] {
  return properties.flatMap((property) => {
    if (!property.publicArea) return [];
    const { price } = cardNightlyPrice(property, guests, onDate);
    return [
      {
        id: property.id,
        lat: property.publicArea.lat,
        lng: property.publicArea.lng,
        label: `€${price}`,
        accessibilityLabel: `${localizedText(property.title, language)}, ${priceLabel(price)}`,
      },
    ];
  });
}
