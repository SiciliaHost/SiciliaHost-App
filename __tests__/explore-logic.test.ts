// Area A: parametri di ricerca, collegamenti (i contratti con le altre aree), filtri e pin.
import { bookingHref, casaHref, messageHostHref, searchHref, siteHouseUrl, zonaHref } from '@/features/explore/links';
import { hasSearch, parseSearchQuery } from '@/features/explore/params';
import { buildPins, filterProperties, priceDate } from '@/features/explore/results';
import { NO_STAY_FILTERS } from '@/site/stayFilters';
import type { PublicProperty } from '@/api';

import { makeProperty } from './explore-fixtures';

const TODAY = '2026-12-01';

describe('parseSearchQuery', () => {
  it('legge zona, date e ospiti', () => {
    expect(parseSearchQuery({ zone: ' Mondello ', checkIn: '2026-12-10', checkOut: '2026-12-14', guests: '3' }, TODAY)).toEqual({
      zone: 'Mondello',
      checkIn: '2026-12-10',
      checkOut: '2026-12-14',
      guests: 3,
    });
  });

  it.each([
    ['passate', { checkIn: '2026-11-30', checkOut: '2026-12-04' }, {}],
    ['malformate', { checkIn: '10/12/2026', checkOut: 'domani' }, {}],
    ['inesistenti', { checkIn: '2027-02-30', checkOut: '2027-03-04' }, {}],
    ['con partenza senza arrivo', { checkOut: '2026-12-14' }, {}],
    ['con partenza non dopo l’arrivo', { checkIn: '2026-12-10', checkOut: '2026-12-10' }, { checkIn: '2026-12-10' }],
  ])('scarta le date %s', (_name, raw, expected) => {
    expect(parseSearchQuery(raw, TODAY)).toEqual(expected);
  });

  it('accetta oggi come arrivo', () => {
    expect(parseSearchQuery({ checkIn: TODAY }, TODAY)).toEqual({ checkIn: TODAY });
  });

  it.each(['0', '51', '-1', '2.5', 'due', ''])('scarta guests=%s', (guests) => {
    expect(parseSearchQuery({ guests }, TODAY)).toEqual({});
  });

  it('con parametri ripetuti prende il primo e ignora la zona vuota', () => {
    expect(parseSearchQuery({ zone: ['  ', 'Cefalù'], guests: ['2', '9'] }, TODAY)).toEqual({ guests: 2 });
  });

  it('dice se c’è qualcosa da cercare', () => {
    expect(hasSearch({})).toBe(false);
    expect(hasSearch({ guests: 2 })).toBe(true);
    expect(hasSearch({ zone: 'Kalsa' })).toBe(true);
  });
});

describe('collegamenti', () => {
  it('«Prenota» porta solo ciò che l’utente ha scelto', () => {
    expect(bookingHref('abc', {})).toBe('/prenota/abc');
    expect(bookingHref('abc', { guests: 3 })).toBe('/prenota/abc?guests=3');
    expect(bookingHref('abc', { checkIn: '2026-12-10', checkOut: '2026-12-14', guests: 3 })).toBe(
      '/prenota/abc?checkIn=2026-12-10&checkOut=2026-12-14&guests=3'
    );
  });

  it('le date vanno solo in coppia', () => {
    expect(bookingHref('abc', { checkIn: '2026-12-10' })).toBe('/prenota/abc');
  });

  it('«Scrivi all’host»', () => {
    expect(messageHostHref('abc')).toBe('/messaggi/nuovo?casa=abc');
  });

  it('ricerca, scheda e zona', () => {
    expect(searchHref({})).toBe('/search');
    expect(searchHref({ zone: 'Isola delle Femmine', guests: 2 })).toBe('/search?zone=Isola%20delle%20Femmine&guests=2');
    expect(casaHref('abc')).toBe('/casa/abc');
    expect(casaHref('abc', { checkIn: '2026-12-10', checkOut: '2026-12-14', guests: 2 })).toBe(
      '/casa/abc?checkIn=2026-12-10&checkOut=2026-12-14&guests=2'
    );
    expect(zonaHref('palermo-kalsa')).toBe('/zona/palermo-kalsa');
  });

  it('codifica gli id', () => {
    expect(bookingHref('a/b?c', {})).toBe('/prenota/a%2Fb%3Fc');
    expect(messageHostHref('a&b')).toBe('/messaggi/nuovo?casa=a%26b');
  });

  it('il link da condividere è quello del sito nella lingua dell’app', () => {
    expect(siteHouseUrl('abc', 'fr')).toBe('https://siciliahost.com/fr/property/abc');
  });
});

describe('filtri', () => {
  const cheap = makeProperty({ id: 'cheap', basePricePerNight: 50, bedrooms: 1, amenities: ['wifi'] });
  const surcharged = makeProperty({ id: 'surcharged', basePricePerNight: 55, guestSurcharges: { '4': 20 }, bedrooms: 2, amenities: ['wifi', 'pool'] });
  const discounted = makeProperty({
    id: 'discounted',
    basePricePerNight: 80,
    bedrooms: undefined,
    amenities: [],
    promotions: [{ startDate: '2026-12-01', endDate: '2026-12-31', discountType: 'percentage', discountValue: 50 }],
  });
  const all: PublicProperty[] = [cheap, surcharged, discounted];
  const ids = (list: PublicProperty[]) => list.map((p) => p.id);

  it('il prezzo è quello dell’arrivo cercato, altrimenti di oggi', () => {
    expect(priceDate({ checkIn: '2026-12-10' }, TODAY)).toBe('2026-12-10');
    expect(priceDate({}, TODAY)).toBe(TODAY);
  });

  it('la fascia usa il prezzo della scheda: extra ospiti e promozioni compresi', () => {
    const upTo60 = { ...NO_STAY_FILTERS, band: 0 };
    expect(ids(filterProperties(all, upTo60, undefined, TODAY))).toEqual(['cheap', 'surcharged', 'discounted']);
    expect(ids(filterProperties(all, upTo60, 4, TODAY))).toEqual(['cheap', 'discounted']);
  });

  it('camere e servizi', () => {
    expect(ids(filterProperties(all, { ...NO_STAY_FILTERS, bedrooms: 2 }, undefined, TODAY))).toEqual(['surcharged']);
    expect(ids(filterProperties(all, { ...NO_STAY_FILTERS, amenities: ['wifi'] }, undefined, TODAY))).toEqual(['cheap', 'surcharged']);
  });
});

describe('pin della mappa', () => {
  const options = { language: 'it' as const, onDate: TODAY, priceLabel: (price: number) => `Da €${price} / notte` };

  it('usa solo l’area pubblica, mai il punto esatto', () => {
    const pins = buildPins(
      [
        makeProperty({ id: 'both', publicArea: { lat: 38.1, lng: 13.3 }, coordinates: { lat: 38.10123, lng: 13.30456 } }),
        makeProperty({ id: 'exact-only', publicArea: undefined, coordinates: { lat: 38.2, lng: 13.4 } }),
        makeProperty({ id: 'none', publicArea: undefined, coordinates: undefined }),
      ],
      options
    );
    expect(pins.map((p) => p.id)).toEqual(['both']);
    expect(pins[0]).toMatchObject({ lat: 38.1, lng: 13.3 });
  });

  it('la pillola mostra il prezzo e si annuncia con titolo e prezzo', () => {
    const [pin] = buildPins([makeProperty({ id: 'a', basePricePerNight: 90 })], options);
    expect(pin.label).toBe('€90');
    expect(pin.accessibilityLabel).toBe('Casa di prova, Da €90 / notte');
  });
});
