// La scheda «Soggiorni» (`/soggiorni`): le case di SiciliaHost, in colonne, con la ricerca. La rotta `/search` e i suoi link continuano a funzionare, con la freccia indietro.
import { userEvent } from '@testing-library/react-native';
import { Dimensions, StyleSheet } from 'react-native';
import { renderRouter, screen, waitFor } from 'expo-router/testing-library';

import { makeProperty } from './explore-fixtures';

jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), useFonts: () => [true, null] }));

const mockBackend = jest.fn<Promise<unknown>, [string]>();
jest.mock('@/api/http', () => ({
  ...jest.requireActual('@/api/http'),
  request: () => new Promise(() => undefined),
  getJson: (path: string) => mockBackend(path),
  getJsonOrNull: (path: string) => mockBackend(path),
}));
jest.mock('firebase/functions', () => ({ getFunctions: () => ({}), httpsCallable: () => () => new Promise(() => undefined) }));
jest.mock('@/api/firebase', () => {
  const auth = () => ({ currentUser: null, authStateReady: async () => undefined, _getPersistenceType: () => 'LOCAL' });
  return { DEFAULT_APP_NAME: '[DEFAULT]', GUEST_HUB_APP_NAME: 'guest-hub', firebaseApp: () => ({}), functionsClient: () => ({}), accountAuth: auth, guestHubAuth: auth };
});
jest.mock('firebase/auth', () => ({
  onAuthStateChanged: (_auth: unknown, next: (user: null) => void) => {
    next(null);
    return () => undefined;
  },
  signOut: async () => undefined,
  signInWithCustomToken: () => new Promise(() => undefined),
}));

jest.setTimeout(30_000);

const kalsa = makeProperty({ id: 'kalsa', title: { it: 'Casa alla Kalsa', en: 'Kalsa house' }, zone: 'Palermo — Kalsa', basePricePerNight: 90 });
const mondello = makeProperty({ id: 'mondello', title: { it: 'Villa a Mondello', en: 'Mondello villa' }, zone: 'Mondello', basePricePerNight: 150 });
const ORIGINAL = Dimensions.get('window');

beforeEach(() => {
  Dimensions.set({ window: { ...ORIGINAL, width: 390, height: 800, fontScale: 1 } });
  mockBackend.mockReset();
  mockBackend.mockImplementation(async (path) => {
    const [route, query = ''] = path.split('?');
    const zone = new URLSearchParams(query).get('zone');
    if (route === '/searchProperties') return [kalsa, mondello].filter((house) => !zone || house.zone === zone);
    const houses = [kalsa, mondello];
    if (route.startsWith('/getPropertyDetail/')) return houses.find((house) => route.endsWith(`/${house.id}`)) ?? null;
    if (route.startsWith('/getPropertyAvailability/')) return { blocked: [] };
    return [];
  });
});
afterAll(() => Dimensions.set({ window: ORIGINAL }));

const widthOf = (id: string) => StyleSheet.flatten(screen.getByTestId(`house-tile:${id}`).props.style).width as number;

describe('scheda Soggiorni', () => {
  it('pillola di ricerca, filtri, e tutte le case in due colonne, senza dover cercare', async () => {
    await renderRouter('./src/app', { initialUrl: '/soggiorni' });
    expect(await screen.findByTestId('property-card:kalsa')).toBeOnTheScreen();
    expect(screen.getByTestId('route:(tabs)/soggiorni')).toBeOnTheScreen();
    expect(screen.getByTestId('search-pill')).toBeOnTheScreen();
    expect(screen.getByTestId('filters-button')).toBeOnTheScreen();
    expect(widthOf('kalsa')).toBe(169);
    expect(widthOf('mondello')).toBe(169);
    // Scheda principale: nessuna intestazione né freccia.
    expect(screen.queryByRole('button', { name: 'Back' })).toBeNull();
    expect(screen.getByRole('tab', { name: 'Stays' })).toBeSelected();
  });

  it('una colonna su un telefono stretto', async () => {
    Dimensions.set({ window: { ...ORIGINAL, width: 320, height: 800, fontScale: 1 } });
    await renderRouter('./src/app', { initialUrl: '/soggiorni' });
    await screen.findByTestId('property-card:kalsa');
    expect(widthOf('kalsa')).toBe(280);
  });

  it.each([
    [437, 2, 397], // caratteri molto grandi: una colonna anche su un pannello largo
    [437, 1, 192], // un pannello del Fold a testo normale: due
  ])('a %i dp con testo %sx le case sono larghe %i', async (width, fontScale, expected) => {
    Dimensions.set({ window: { ...ORIGINAL, width, height: 800, fontScale } });
    await renderRouter('./src/app', { initialUrl: '/soggiorni' });
    await screen.findByTestId('property-card:kalsa');
    expect(widthOf('kalsa')).toBe(expected);
  });

  it('la scheda della casa è compatta: nome e prezzo, senza la riga della zona', async () => {
    await renderRouter('./src/app', { initialUrl: '/soggiorni' });
    await screen.findByTestId('property-card:kalsa');
    expect(screen.getByText('Kalsa house')).toBeOnTheScreen();
    expect(screen.queryByText(/Palermo — Kalsa/)).toBeNull();
  });

  it('la ricerca da qui cambia i parametri della scheda stessa e filtra', async () => {
    await renderRouter('./src/app', { initialUrl: '/soggiorni' });
    await userEvent.press(await screen.findByTestId('search-pill'));
    await userEvent.press(await screen.findByRole('button', { name: 'Mondello' }));
    await userEvent.press(screen.getAllByRole('button', { name: 'Search' }).at(-1)!);
    await waitFor(() => expect(screen).toHavePathname('/soggiorni'));
    expect(screen).toHaveSearchParams({ zone: 'Mondello' });
    await waitFor(() => expect(screen.queryByTestId('property-card:kalsa')).toBeNull());
    expect(screen.getByTestId('property-card:mondello')).toBeOnTheScreen();
  });

  it('una casa apre la sua scheda', async () => {
    await renderRouter('./src/app', { initialUrl: '/soggiorni' });
    await userEvent.press(await screen.findByTestId('property-card:mondello'));
    await waitFor(() => expect(screen).toHavePathname('/casa/mondello'));
  });
});

describe('rotta /search', () => {
  it('resta com’era: con l’intestazione e la freccia, e con i parametri del link', async () => {
    await renderRouter('./src/app', { initialUrl: '/search?zone=Mondello&guests=2' });
    expect(await screen.findByTestId('route:search')).toBeOnTheScreen();
    expect(await screen.findByTestId('property-card:mondello')).toBeOnTheScreen();
    expect(screen.queryByTestId('property-card:kalsa')).toBeNull();
    expect(screen.getByRole('button', { name: 'Back' })).toBeOnTheScreen();
  });
});
