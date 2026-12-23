// «Intorno a me», le funzioni pure: ordine per distanza, filtri, raggi e formato.
import { aroundEntries, distanceText, MAX_RADIUS_M, nextRadius, RADII_M, within } from '@/features/guide/around/logic';
import { ALL_PLACES } from '@/features/guide/catalog/data';
import { isOpenAt } from '@/features/guide/catalog/logic';
import { PALERMO_CENTER } from '@/features/guide/geo';
import { STORIES } from '@/features/walk/stories';

const CENTER = PALERMO_CENTER.coordinates;
const TUESDAY = new Date('2026-12-01T12:00:00+01:00');

describe('aroundEntries', () => {
  const all = aroundEntries(CENTER, { kind: 'all', openAt: null });

  it('unisce luoghi e curiosità, dal più vicino, con chiavi uniche', () => {
    expect(all).toHaveLength(ALL_PLACES.length + STORIES.length);
    expect(all.map((e) => e.meters)).toEqual([...all.map((e) => e.meters)].sort((a, b) => a - b));
    expect(new Set(all.map((e) => e.key)).size).toBe(all.length);
    expect(all.every((e) => e.minutes >= 1)).toBe(true);
  });

  it('filtra per tipo; «aperti ora» tocca solo i luoghi', () => {
    expect(aroundEntries(CENTER, { kind: 'places', openAt: null }).every((e) => e.type === 'place')).toBe(true);
    expect(aroundEntries(CENTER, { kind: 'stories', openAt: TUESDAY })).toHaveLength(STORIES.length);
    const open = aroundEntries(CENTER, { kind: 'all', openAt: TUESDAY });
    expect(open.filter((e) => e.type === 'story')).toHaveLength(STORIES.length);
    expect(open.every((e) => e.type === 'story' || isOpenAt(e.place, TUESDAY) === true)).toBe(true);
  });

  it('allarga solo al raggio che aggiunge qualcosa', () => {
    expect(within(all, RADII_M[0]).every((e) => e.meters <= 1000)).toBe(true);
    expect(nextRadius(all, 1000)).toBe(2000);
    expect(nextRadius(all, MAX_RADIUS_M)).toBeNull();
    const onlyFar = [{ ...all[0], meters: 3000 }];
    expect(nextRadius(onlyFar, 1000)).toBe(5000);
  });
});

it.each([
  [4, 'it', '10 m'],
  [347, 'it', '350 m'],
  [994, 'it', '990 m'],
  [996, 'it', '1,0 km'],
  [2340, 'it', '2,3 km'],
  [12_000, 'en', '12.0 km'],
])('%d m in %s è «%s»', (meters, locale, text) => {
  expect(distanceText(meters, locale)).toBe(text);
});
