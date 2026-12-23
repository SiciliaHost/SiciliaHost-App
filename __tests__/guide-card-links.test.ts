// Ogni id di luogo che percorsi, giri, gite e mercati citano deve avere una scheda. Le eccezioni
// sono elencate una per una con il motivo, e un'eccezione che ha ormai la scheda va tolta.
import { catalogPlace } from '@/features/guide/catalog/data';
import { ROUTES } from '@/features/guide/routes/data';
import { DISH_BY_ID, FOOD_WALK, MARKETS } from '@/features/guide/worlds/cibo/data';
import { ITINERARIES as TRIP_DAYS, TRIPS } from '@/features/guide/worlds/gite/data';
import { TRIP_SEE_PLACES } from '@/features/guide/worlds/gite/ui/TripCard';
import { ITINERARIES as MUSEUM_WALKS, MUSEUM_PLACES } from '@/features/guide/worlds/musei/data';
import { BEACHES } from '@/features/guide/worlds/spiagge/data';

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));

const AWAITING_DATA = 'spiaggia o meta di gita: la scheda arriva con outside.generated.json';
const EXCEPTIONS: Record<string, string> = Object.fromEntries(
  ['barcarello', 'isola-delle-femmine', 'capo-zafferano', 'cefalu', 'zingaro', 'san-vito-lo-capo', 'monreale', 'bagheria', 'corleone', 'erice', 'segesta', 'trapani-saline'].map((id) => [id, AWAITING_DATA])
);

const cited: Record<string, string[]> = {
  percorsi: ROUTES.flatMap((route) => [route.coverId, ...route.stops.map((stop) => stop.placeId)]),
  'giri dei musei': MUSEUM_WALKS.flatMap((walk) => walk.stops),
  musei: MUSEUM_PLACES.map((place) => place.id),
  mercati: [...MARKETS.map((market) => market.id), ...FOOD_WALK.map((stop) => stop.market)],
  spiagge: BEACHES.map((beach) => beach.id),
  gite: [...TRIPS.flatMap((trip) => [trip.id, ...(trip.beachId ? [trip.beachId] : [])]), ...Object.values(TRIP_SEE_PLACES).flat()],
  giornate: TRIP_DAYS.flatMap((day) => day.stops.map((stop) => stop.id)),
};

it.each(Object.entries(cited))('%s: ogni luogo citato ha una scheda o un’eccezione motivata', (_, ids) => {
  expect(ids.filter((id) => !catalogPlace(id) && !EXCEPTIONS[id])).toEqual([]);
});

it('un’eccezione che ha ormai la scheda va tolta', () => {
  expect(Object.keys(EXCEPTIONS).filter((id) => catalogPlace(id))).toEqual([]);
});

it('ogni piatto citato da mercati e percorso a piedi ha una scheda', () => {
  const dishes = [...MARKETS.flatMap((market) => market.dishes), ...FOOD_WALK.flatMap((stop) => stop.dishes)];
  expect(dishes.filter((id) => !DISH_BY_ID[id])).toEqual([]);
});
