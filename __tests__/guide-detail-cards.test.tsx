// Le schede di dettaglio: galleria, spiagge e mete delle gite, piatti, nomi toccabili nelle carte.
// I dati di spiagge/gite e delle schede dei piatti qui sono finti; quelli veri li prova guide-catalog-screens.
import 'react-native-gesture-handler/jestSetup';

import { fireEvent, render, screen, userEvent, within } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { catalogPlace, PlaceDetailScreen } from '@/features/guide/catalog';
import { galleryPhotos } from '@/features/guide/catalog/gallery';
import type { PlacePhoto } from '@/features/guide/catalog/types';
import { CiboScreen } from '@/features/guide/worlds/cibo';
import { DishScreen } from '@/features/guide/worlds/cibo/DishScreen';
import { ItineraryCard, TripCard } from '@/features/guide/worlds/gite/ui';
import { tripById } from '@/features/guide/worlds/gite/data';
import { resolveItineraries } from '@/features/guide/worlds/gite/logic';
import { FreeSundaySection } from '@/features/guide/worlds/musei/FreeSundaySection';
import { ItinerarySection } from '@/features/guide/worlds/musei/ItinerarySection';
import { I18nProvider } from '@/i18n';

jest.setTimeout(30000);
jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), useFonts: () => [true, null] }));
jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default);
const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, replace: jest.fn(), back: jest.fn(), canGoBack: () => true }),
  useLocalSearchParams: () => ({}),
}));

jest.mock('@/features/guide/catalog/outside.generated.json', () =>
  ['cefalu', 'bagheria', 'capo-zafferano', 'zingaro'].map((id) => ({
    id,
    name: `Scheda ${id}`,
    category: 'town',
    zone: 'Zona',
    coordinates: { lat: 38, lng: 13 },
    coordinatesSource: 'https://www.wikidata.org/wiki/Q1',
    tags: [],
    visitMinutes: 60,
    summary: { it: 'Testo finto', en: 'x', fr: 'x', pl: 'x' },
    photo: null,
    gallery: [],
    wikipedia: 'https://it.wikipedia.org/wiki/X',
    wikidata: 'Q1',
    checkedAt: '2026-12-23',
  }))
);
jest.mock('@/features/guide/worlds/cibo/dishMedia', () => ({
  DISH_MEDIA: {
    panelle: {
      summary: { it: 'Descrizione finta delle panelle', en: 'x', fr: 'x', pl: 'x' },
      photos: [{ file: 'a.jpg', url: 'https://example.org/a.jpg', author: 'Autore A', license: 'CC0', licenseUrl: 'https://example.org/l', sourceUrl: 'https://example.org/s' }],
      source: 'https://it.wikipedia.org/wiki/Panella',
      verifiedAt: '2026-12-23',
    },
  },
}));

const wrap = (ui: ReactNode) => <I18nProvider deviceTags={['it']}>{ui}</I18nProvider>;
// Martedì 1 dicembre 2026, 12:00 a Roma.
const NOON = new Date('2026-12-01T11:00:00Z');
const toPlace = (id: string) => ({ pathname: '/guida/luogo/[id]', params: { id } });
const toDish = (id: string) => ({ pathname: '/guida/piatto/[id]', params: { id } });

beforeEach(() => mockPush.mockClear());

it('galleria: copertina e altre foto senza doppioni, con il nostro User-Agent', () => {
  const photo = (file: string) => ({ file, url: `https://example.org/${file}`, author: 'A', license: 'CC0', licenseUrl: 'https://example.org/l', sourceUrl: 'https://example.org/s' }) as PlacePhoto;
  const photos = galleryPhotos([photo('1'), photo('1'), null, photo('2')]);
  expect(photos.map((p) => p.source.uri)).toEqual(['https://example.org/1', 'https://example.org/2']);
  expect(photos[0].fullSource?.headers?.['User-Agent']).toContain('SiciliaHost-App');
});

describe('spiagge e mete delle gite', () => {
  it('Cefalù è spiaggia e gita: una sola scheda con un solo «Come arrivare»', async () => {
    await render(wrap(<PlaceDetailScreen id="cefalu" now={NOON} />));
    expect(screen.getAllByTestId('place-card')).toHaveLength(1);
    expect(screen.getAllByText('Come arrivare')).toHaveLength(1);
    expect(screen.getByText('Cosa vedere')).toBeOnTheScreen();
    expect(screen.getByText('La rocca sopra il paese')).toBeOnTheScreen();
    expect(screen.queryByText('Vedi la spiaggia')).toBeNull();
    // Niente doppioni: un riassunto solo e i chilometri su strada una volta.
    expect(screen.queryByText(/^La spiaggia di sabbia del paese, sotto/)).toBeNull();
    expect(screen.getAllByText(/70 km su strada/)).toHaveLength(1);
    expect(screen.queryByRole('link', { name: 'Cefalù' })).toBeNull();
    expect(screen.queryByTestId('place-gallery')).toBeNull();
    expect(screen.queryByTestId('place-visit')).toBeNull();
    // Coordinate di Wikipedia, non di Wikidata.
    expect(screen.getByText('Coordinate: it.wikipedia.org')).toBeOnTheScreen();
  });

  it('lo Zingaro tiene l’orario della riserva e i sentieri', async () => {
    await render(wrap(<PlaceDetailScreen id="zingaro" now={NOON} />));
    expect(screen.getByTestId('place-card-status')).toBeOnTheScreen();
    expect(screen.queryByTestId('place-hours-unknown')).toBeNull();
    expect(screen.getByText(/Sentieri da 7 a 13 km/)).toBeOnTheScreen();
    expect(screen.queryByText(/^Calette di ciottoli sotto pareti/)).toBeNull();
    expect(screen.queryByText(/Sentiero costiero: circa/)).toBeNull();
  });

  it('una spiaggia della città mostra anche fondale e come arrivare', async () => {
    await render(wrap(<PlaceDetailScreen id="mondello" now={NOON} />));
    expect(screen.getByText('Come arrivare')).toBeOnTheScreen();
    expect(screen.getByText(/806, 704/)).toBeOnTheScreen();
    expect(screen.getByTestId('place-visit')).toBeOnTheScreen();
    // Punto scritto a mano: non si attribuisce a una fonte.
    expect(screen.queryByText(/^Coordinate:/)).toBeNull();
  });

  it('il nome della spiaggia vicina porta alla sua scheda', async () => {
    await render(wrap(<TripCard trip={tripById('bagheria')!} initiallyOpen now={NOON} />));
    await fireEvent.press(screen.getByRole('link', { name: 'Vedi la spiaggia' }));
    expect(mockPush).toHaveBeenCalledWith(toPlace('capo-zafferano'));
  });

  it('Monreale: il Duomo citato tra le cose da vedere ha il suo collegamento', async () => {
    await render(wrap(<TripCard trip={tripById('monreale')!} initiallyOpen now={NOON} />));
    await fireEvent.press(screen.getByRole('link', { name: catalogPlace('monreale-duomo')!.name }));
    expect(mockPush).toHaveBeenCalledWith(toPlace('monreale-duomo'));
  });

  it('le tappe delle giornate già pensate portano alle schede', async () => {
    const day = resolveItineraries().find((it) => it.id === 'villeEMare')!;
    await render(wrap(<ItineraryCard itinerary={day} />));
    await fireEvent.press(screen.getByRole('link', { name: 'Capo Zafferano' }));
    expect(mockPush).toHaveBeenCalledWith(toPlace('capo-zafferano'));
  });
});

describe('musei: domeniche gratuite e giri a piedi', () => {
  it('ogni nome della domenica gratuita è un collegamento', async () => {
    await render(wrap(<FreeSundaySection now={NOON} />));
    const links = screen.getAllByRole('link');
    expect(links.length).toBeGreaterThan(0);
    await fireEvent.press(links[0]);
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/guida/luogo/[id]', params: { id: expect.any(String) } });
  });

  it('la tappa apre la scheda; la mappa è un pulsante a parte', async () => {
    await render(wrap(<ItinerarySection now={NOON} />));
    await userEvent.press(screen.getByTestId('museums-itinerary-stop:palazzo-normanni'));
    expect(mockPush).toHaveBeenCalledWith(toPlace('palazzo-normanni'));
    mockPush.mockClear();
    await userEvent.press(screen.getByTestId('museums-itinerary-map:palazzo-normanni'));
    expect(mockPush).not.toHaveBeenCalledWith(toPlace('palazzo-normanni'));
  });
});

describe('cibo', () => {
  it('nomi di piatti e mercati portano alle schede', async () => {
    await render(wrap(<CiboScreen now={NOON} />));
    await fireEvent.press(within(screen.getByTestId('dish:panelle')).getByRole('link', { name: 'Panelle' }));
    expect(mockPush).toHaveBeenLastCalledWith(toDish('panelle'));
    await fireEvent.press(screen.getByTestId('market:ballaro-dish:crocche'));
    expect(mockPush).toHaveBeenLastCalledWith(toDish('crocche'));
    await fireEvent.press(screen.getByTestId('food-walk-dish:capo:sfincione'));
    expect(mockPush).toHaveBeenLastCalledWith(toDish('sfincione'));
    await fireEvent.press(screen.getByTestId('food-walk-stop:capo'));
    expect(mockPush).toHaveBeenLastCalledWith(toPlace('capo'));
  });

  it('la scheda del piatto: foto, descrizione dei dati, avvertenze, mercati, fonte', async () => {
    await render(wrap(<DishScreen id="panelle" />));
    expect(screen.getByTestId('dish-gallery')).toBeOnTheScreen();
    expect(screen.getByText('Descrizione finta delle panelle')).toBeOnTheScreen();
    expect(screen.getByTestId('dish:panelle-warnings')).toBeOnTheScreen();
    expect(screen.getByTestId('dish-disclaimer')).toBeOnTheScreen();
    expect(screen.getByTestId('dish-media-source')).toBeOnTheScreen();
    expect(screen.queryByRole('link', { name: 'Panelle' })).toBeNull();
    const markets = within(screen.getByTestId('dish-markets'));
    expect(markets.getAllByRole('link')).toHaveLength(3);
    await fireEvent.press(markets.getByRole('link', { name: catalogPlace('ballaro')!.name }));
    expect(mockPush).toHaveBeenCalledWith(toPlace('ballaro'));
  });

  it('senza dati propri né mercati: niente galleria e niente «dove»', async () => {
    await render(wrap(<DishScreen id="cannolo" />));
    expect(screen.getByTestId('dish:cannolo')).toBeOnTheScreen();
    expect(screen.queryByTestId('dish-gallery')).toBeNull();
    expect(screen.queryByTestId('dish-markets')).toBeNull();
  });

  it.each(['non-esiste', 'toString'])('id sconosciuto (%s): «non trovato»', async (id) => {
    await render(wrap(<DishScreen id={id} />));
    expect(screen.getByTestId('route:guida/piatto/[id]')).toBeOnTheScreen();
    expect(screen.getByText('Piatto non trovato')).toBeOnTheScreen();
  });
});
