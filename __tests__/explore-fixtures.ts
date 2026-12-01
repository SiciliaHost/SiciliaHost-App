// Case inventate per i test dell'area A (nessun dato vero).
import type { PropertyDetail } from '@/api';

export function makeProperty(overrides: Partial<PropertyDetail> = {}): PropertyDetail {
  return {
    id: 'casa-prova',
    title: { it: 'Casa di prova', en: 'Test house' },
    description: { it: 'Una casa inventata per i test.', en: 'A made-up house for tests.' },
    zone: 'Palermo — Kalsa',
    basePricePerNight: 80,
    cleaningFee: 30,
    depositPercentage: 30,
    cancellationPolicy: { freeUntilDaysBefore: 15 },
    requiresManualConfirmation: true,
    photos: ['https://example.test/1.jpg', 'https://example.test/2.jpg'],
    amenities: ['wifi'],
    publicArea: { lat: 38.115, lng: 13.371 },
    areaRadiusM: 400,
    seasonalRates: [],
    ...overrides,
  };
}
