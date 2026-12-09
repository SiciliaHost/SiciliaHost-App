// La home nuova: ricerca, megamenù (Eventi e Soggiorni), case in colonne e nient'altro. I blocchi
// tolti (titolo, Guida, eventi in evidenza, zone, «perché prenotare qui») non ci sono più.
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
jest.mock('@/features/explore/weather/source', () => ({ weather: { get: () => new Promise(() => undefined) } }));

jest.setTimeout(30_000);

const ids = ['uno', 'due', 'tre'];
const houses = ids.map((id) => makeProperty({ id, title: { it: `Casa ${id}`, en: `House ${id}` }, zone: 'Palermo — Kalsa', basePricePerNight: 90 }));
const ORIGINAL = Dimensions.get('window');

// Si impostano prima del render.
function setWindow(width: number, fontScale: number) {
  Dimensions.set({ window: { ...ORIGINAL, width, height: 800, fontScale } });
}

beforeEach(() => {
  mockBackend.mockReset();
  mockBackend.mockImplementation(async (path) => {
    if (path.startsWith('/listEvents')) return [];
    if (path.startsWith('/getPropertyDetail/')) return houses.find((house) => path.endsWith(`/${house.id}`)) ?? null;
    if (path.startsWith('/getPropertyAvailability/')) return { blocked: [] };
    return houses;
  });
  setWindow(390, 1);
});
afterAll(() => Dimensions.set({ window: ORIGINAL }));

const widthOf = (id: string) => StyleSheet.flatten(screen.getByTestId(`home-house:${id}`).props.style).width as number;

describe('megamenù', () => {
  it('ha Eventi e Soggiorni come pulsanti con solo icona ed etichetta', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    const events = await screen.findByRole('button', { name: 'Events' });
    const stays = screen.getByRole('button', { name: 'Stays' });
    expect(events).toBeOnTheScreen();
    expect(stays).toBeOnTheScreen();
    // Nessuna anteprima né frase: l'etichetta accessibile è il solo titolo.
    expect(events.props.accessibilityLabel).toBe('Events');
    expect(stays.props.accessibilityLabel).toBe('Stays');
  });

  it('sta sotto la ricerca e sopra le case', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    await screen.findByTestId('property-card:uno');
    const order: string[] = [];
    const wanted = ['search-pill', 'home-menu', 'home-houses'];
    const visit = (node: unknown): void => {
      if (!node || typeof node !== 'object') return;
      const element = node as { props?: { testID?: string }; children?: unknown[] | null };
      const id = element.props?.testID;
      if (id && wanted.includes(id) && !order.includes(id)) order.push(id);
      (element.children ?? []).forEach(visit);
    };
    const tree = screen.toJSON();
    (Array.isArray(tree) ? tree : [tree]).forEach(visit);
    expect(order).toEqual(wanted);
  });

  it('Eventi apre la scheda Eventi, Soggiorni la scheda Soggiorni, con la scheda selezionata', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    await userEvent.press(await screen.findByTestId('home-menu:events'));
    expect(await screen.findByTestId('route:(tabs)/eventi')).toBeOnTheScreen();
    expect(screen).toHavePathname('/eventi');
    expect(screen.getByRole('tab', { name: 'Events' })).toBeSelected();

    await userEvent.press(screen.getByRole('tab', { name: 'Explore' }));
    await userEvent.press(await screen.findByTestId('home-menu:stays'));
    expect(await screen.findByTestId('route:(tabs)/soggiorni')).toBeOnTheScreen();
    expect(screen.getByRole('tab', { name: 'Stays' })).toBeSelected();
  });

  it.each([
    [320, 1, 134], // i due pulsanti affiancati anche a 320 dp: (280 - 12) / 2
    [320, 1.3, 280], // con il testo grande si impilano, a tutta larghezza
    [437, 1.5, 192],
  ])('finestra %i dp, testo %sx: pulsanti larghi %i', async (width, fontScale, expected) => {
    setWindow(width, fontScale);
    await renderRouter('./src/app', { initialUrl: '/' });
    const events = await screen.findByTestId('home-menu:events');
    expect(StyleSheet.flatten(events.props.style).width).toBe(expected);
    expect(StyleSheet.flatten(screen.getByTestId('home-menu:stays').props.style).width).toBe(expected);
  });
});

describe('case in colonne', () => {
  it('due colonne di schede compatte su un telefono normale: foto, nome, prezzo da', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    expect(await screen.findByTestId('property-card:uno')).toBeOnTheScreen();
    // (390 - 40 - 12) / 2
    for (const id of ids) expect(widthOf(id)).toBe(169);
    const card = screen.getByTestId('property-card:uno');
    expect(card.props.accessibilityLabel).toContain('House uno');
    // Niente righe di dettaglio nella scheda: solo il nome e il prezzo.
    expect(screen.queryByText(/Palermo — Kalsa/)).toBeNull();
    expect(screen.getByText('House uno')).toBeOnTheScreen();
  });

  it('una colonna su un telefono stretto', async () => {
    setWindow(320, 1);
    await renderRouter('./src/app', { initialUrl: '/' });
    await screen.findByTestId('property-card:uno');
    for (const id of ids) expect(widthOf(id)).toBe(280);
  });

  it('una colonna con i caratteri molto grandi, anche su un pannello largo come quello del Fold', async () => {
    setWindow(437, 2);
    await renderRouter('./src/app', { initialUrl: '/' });
    await screen.findByTestId('property-card:uno');
    for (const id of ids) expect(widthOf(id)).toBe(397);
  });

  it('due colonne in un pannello del Fold (437 dp) a testo normale', async () => {
    setWindow(437, 1);
    await renderRouter('./src/app', { initialUrl: '/' });
    await screen.findByTestId('property-card:uno');
    for (const id of ids) expect(widthOf(id)).toBe(192);
  });

  it('una casa apre la sua scheda', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    await userEvent.press(await screen.findByTestId('property-card:due'));
    await waitFor(() => expect(screen).toHavePathname('/casa/due'));
  });
});

describe('blocchi tolti dalla home', () => {
  it('niente titolo, conteggio, Guida, eventi, zone o «perché prenotare qui»', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    await screen.findByTestId('property-card:uno');
    expect(screen.queryByRole('header')).toBeNull();
    expect(screen.queryByTestId('home-discover')).toBeNull();
    expect(screen.queryByTestId('guide-tiles')).toBeNull();
    expect(screen.queryByTestId('home-events')).toBeNull();
    expect(screen.queryByText(/^Scopri Palermo|Discover Palermo|In primo piano|Featured/)).toBeNull();
    expect(screen.queryByText(/Why book|Browse by|homes? available|3 homes/i)).toBeNull();
  });

  it('la Guida e gli eventi si raggiungono dalla barra', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    await screen.findByTestId('property-card:uno');
    expect(screen.getByRole('tab', { name: 'Palermo' })).toBeOnTheScreen();
    expect(screen.getByRole('tab', { name: 'Events' })).toBeOnTheScreen();
  });
});
