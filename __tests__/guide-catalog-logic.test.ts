// Catalogo della guida: ricerca, filtri, vicinanza, tempi a piedi stimati.
import { CATALOG, catalogPlace } from '@/features/guide/catalog';
import { countByCategory, filterCatalog, isOpenAt, nearbyPlaces, normalize, sortByDistance } from '@/features/guide/catalog/logic';
import { formatDuration, legsOf, LONG_WALK_MINUTES, walkMinutes } from '@/features/guide/catalog/walking';
import { pickText } from '@/features/guide/localized';

const place = (id: string) => {
  const found = catalogPlace(id);
  if (!found) throw new Error(`manca ${id}`);
  return found;
};
const summaryIt = (p: { summary: Parameters<typeof pickText>[0] }) => pickText(p.summary, 'it');

describe('ricerca e filtri', () => {
  it('normalizza accenti, apostrofi e maiuscole', () => {
    expect(normalize("Sant'Agostino – Ballarò")).toBe('sant agostino ballaro');
  });

  it('trova «sant agostino» anche senza apostrofo e «ballaro» senza accento', () => {
    expect(filterCatalog(CATALOG, { query: 'sant agostino' }, summaryIt).map((p) => p.id)).toContain('chiesa-sant-agostino');
    expect(filterCatalog(CATALOG, { query: 'ballaro' }, summaryIt).map((p) => p.id)).toContain('ballaro');
  });

  it('cerca anche nel quartiere e nel riassunto, con più parole in AND', () => {
    expect(filterCatalog(CATALOG, { query: 'kalsa' }, summaryIt).length).toBeGreaterThan(5);
    expect(filterCatalog(CATALOG, { query: 'kalsa fontana' }, summaryIt).map((p) => p.id)).toContain('fontana-pretoria');
    expect(filterCatalog(CATALOG, { query: 'zzzzzz' }, summaryIt)).toEqual([]);
  });

  it('filtra per categoria e per etichetta, e li combina', () => {
    const churches = filterCatalog(CATALOG, { category: 'church' });
    expect(churches.length).toBeGreaterThan(10);
    expect(churches.every((p) => p.category === 'church')).toBe(true);
    const baroqueChurches = filterCatalog(CATALOG, { category: 'church', tag: 'baroque' });
    expect(baroqueChurches.length).toBeGreaterThan(0);
    expect(baroqueChurches.length).toBeLessThan(churches.length);
    expect(filterCatalog(CATALOG, { category: 'all' }).length).toBe(CATALOG.length);
  });

  it('«aperti ora» tiene solo i luoghi con orari verificati e aperti, mai quelli senza orari', () => {
    const tuesdayNoon = new Date('2026-12-01T12:00:00+01:00');
    const open = filterCatalog(CATALOG, { openAt: tuesdayNoon });
    expect(open.length).toBeGreaterThan(0);
    expect(open.every((p) => isOpenAt(p, tuesdayNoon) === true)).toBe(true);
    expect(open.map((p) => p.id)).not.toContain('fontana-pretoria');
    expect(isOpenAt(place('fontana-pretoria'), tuesdayNoon)).toBeNull();
  });

  it('i conteggi per categoria sommano al totale', () => {
    const counts = countByCategory(CATALOG);
    const { all, ...categories } = counts;
    expect(all).toBe(CATALOG.length);
    expect(Object.values(categories).reduce((a, b) => a + b, 0)).toBe(all);
  });

  it('i vicini sono ordinati per distanza, senza il luogo stesso', () => {
    const near = nearbyPlaces(place('quattro-canti'), CATALOG, 4, 1.5);
    expect(near.length).toBeGreaterThan(0);
    expect(near.map((n) => n.place.id)).not.toContain('quattro-canti');
    expect(near.map((n) => n.km)).toEqual([...near.map((n) => n.km)].sort((a, b) => a - b));
    const sorted = sortByDistance(CATALOG, place('quattro-canti').coordinates);
    expect(sorted[0].id).toBe('quattro-canti');
  });
});

describe('tempi a piedi stimati', () => {
  it('due punti uguali: zero; due vicini: almeno un minuto', () => {
    const a = place('quattro-canti').coordinates;
    expect(walkMinutes(a, a)).toBe(0);
    expect(walkMinutes(a, place('fontana-pretoria').coordinates)).toBeGreaterThanOrEqual(1);
  });

  it('1 km in linea d’aria sono circa 17 minuti con il 30% di giro in più', () => {
    const a = { lat: 38.1, lng: 13.36 };
    const b = { lat: 38.1 + 1 / 111.195, lng: 13.36 };
    expect(walkMinutes(a, b)).toBe(18);
  });

  it('le tratte sono una in meno dei punti e la tratta lunga è sopra i 40 minuti', () => {
    const points = ['zisa', 'palazzo-normanni', 'mondello'].map((id) => place(id).coordinates);
    const legs = legsOf(points);
    expect(legs).toHaveLength(2);
    expect(legs[1].minutes).toBeGreaterThan(LONG_WALK_MINUTES);
    expect(legsOf([points[0]])).toEqual([]);
  });

  it('formatta le durate senza Intl', () => {
    expect(formatDuration(0)).toBe('0 min');
    expect(formatDuration(45)).toBe('45 min');
    expect(formatDuration(60)).toBe('1 h');
    expect(formatDuration(80)).toBe('1 h 20');
    expect(formatDuration(125)).toBe('2 h 05');
  });
});
