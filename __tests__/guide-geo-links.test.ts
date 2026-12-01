import { PALERMO_CENTER, distanceKm, distanceLabel, formatDistance } from '@/features/guide/geo';
import { nativeMapUrl, safeWebUrl, telUrl } from '@/features/guide/links';

describe('distanze', () => {
  it('Quattro Canti - aeroporto Falcone-Borsellino: circa 25 km in linea d’aria', () => {
    const airport = { lat: 38.17597, lng: 13.09101 };
    const km = distanceKm(PALERMO_CENTER.coordinates, airport);
    expect(km).toBeGreaterThan(23);
    expect(km).toBeLessThan(27);
  });
  it('un punto da sé stesso è a zero', () => {
    expect(distanceKm(PALERMO_CENTER.coordinates, PALERMO_CENTER.coordinates)).toBe(0);
  });
  it('formatta metri e chilometri nella lingua', () => {
    expect(formatDistance(0.347, 'it')).toBe('350 m');
    expect(formatDistance(0.004, 'it')).toBe('10 m');
    expect(formatDistance(2.34, 'it')).toBe('2,3 km');
    expect(formatDistance(2.34, 'en')).toBe('2.3 km');
    expect(formatDistance(27.6, 'it')).toBe('28 km');
    expect(formatDistance(Number.NaN, 'it')).toBe('');
  });
  it('distanceLabel parte dal centro se non c’è la casa', () => {
    expect(distanceLabel(PALERMO_CENTER.coordinates)).toBe('10 m');
  });
});

describe('link', () => {
  it('telUrl tiene solo cifre e il + iniziale', () => {
    expect(telUrl('112')).toBe('tel:112');
    expect(telUrl('+39 091 123 4567')).toBe('tel:+390911234567');
    expect(telUrl('1530')).toBe('tel:1530');
    expect(telUrl('12')).toBeNull();
    expect(telUrl('abc')).toBeNull();
  });
  it('safeWebUrl accetta solo https', () => {
    expect(safeWebUrl('https://www.gesap.it')).toBe('https://www.gesap.it');
    expect(safeWebUrl('http://x.it')).toBeNull();
    expect(safeWebUrl('javascript:alert(1)')).toBeNull();
    expect(safeWebUrl(undefined)).toBeNull();
  });
  it('nativeMapUrl per iOS e Android, con o senza coordinate', () => {
    const target = { name: 'Cappella Palatina', coordinates: { lat: 38.1106, lng: 13.3538 } };
    expect(nativeMapUrl('ios', target)).toBe('https://maps.apple.com/?ll=38.1106,13.3538&q=Cappella%20Palatina');
    expect(nativeMapUrl('android', target)).toBe('geo:38.1106,13.3538?q=38.1106,13.3538(Cappella%20Palatina)');
    expect(nativeMapUrl('android', { address: 'Via Roma 1' })).toBe('geo:0,0?q=Via%20Roma%201');
  });
});

describe('indicazioni con i mezzi pubblici', () => {
  const { transitUrl } = jest.requireActual('@/features/guide/links') as typeof import('@/features/guide/links');
  it('Google Maps in modalità mezzi pubblici su Android, con le coordinate se ci sono', () => {
    expect(transitUrl('android', { coordinates: { lat: 38.1, lng: 13.3 } })).toBe('https://www.google.com/maps/dir/?api=1&destination=38.1%2C13.3&travelmode=transit');
  });
  it('Apple Maps con dirflg=r su iOS; senza coordinate cerca il nome o l’indirizzo', () => {
    expect(transitUrl('ios', { name: 'Stazione Centrale, Palermo' })).toBe('https://maps.apple.com/?daddr=Stazione%20Centrale%2C%20Palermo&dirflg=r');
    expect(transitUrl('android', { address: 'Via Roma 1' })).toContain('destination=Via%20Roma%201');
  });
});

describe('zona di «Bus e tram»', () => {
  const { isInAmatArea, AIRPORT_PMO } = jest.requireActual('@/features/guide/transitZone') as typeof import('@/features/guide/transitZone');
  it.each([
    ['Quattro Canti', { lat: 38.1158, lng: 13.3615 }, true],
    ['Mondello', { lat: 38.1797, lng: 13.3197 }, true],
    ['Monreale', { lat: 38.0817, lng: 13.2889 }, true],
    ['Cefalù', { lat: 38.0394, lng: 14.0219 }, false],
    ['Erice', { lat: 38.0375, lng: 12.5875 }, false],
    ['Segesta', { lat: 37.9414, lng: 12.8325 }, false],
    ['aeroporto di Punta Raisi', AIRPORT_PMO, false],
    ['coordinate non valide', { lat: Number.NaN, lng: 13.3 }, false],
  ])('%s -> %s', (_name, point, expected) => expect(isInAmatArea(point)).toBe(expected));
});
