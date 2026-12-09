// La home nuova: ricerca, megamenù (Cerca, Eventi, Palermo, Profilo), gli slider degli eventi in
// primo piano e di Esplora Palermo, e le case in colonne. I blocchi tolti (titolo, sei pulsanti
// della Guida, zone, «perché prenotare qui») non ci sono più.
import { userEvent } from '@testing-library/react-native';
import { Dimensions, StyleSheet } from 'react-native';
import { renderRouter, screen, waitFor } from 'expo-router/testing-library';

import { makeProperty } from './explore-fixtures';
import { makeEvent } from './fixtures/events';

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
const soon = makeEvent({ id: 'stasera', title: { it: 'Concerto di stasera', en: 'Tonight concert' }, startAt: Date.now() + 3_600_000, endAt: Date.now() + 10_800_000 });
const ORIGINAL = Dimensions.get('window');

// Si impostano prima del render.
function setWindow(width: number, fontScale: number) {
  Dimensions.set({ window: { ...ORIGINAL, width, height: 800, fontScale } });
}

let mockEvents: unknown[] = [];

beforeEach(() => {
  mockEvents = [soon];
  mockBackend.mockReset();
  mockBackend.mockImplementation(async (path) => {
    if (path.startsWith('/listEvents')) return mockEvents;
    if (path.startsWith('/getEventDetail/')) return soon;
    if (path.startsWith('/getPropertyDetail/')) return houses.find((house) => path.endsWith(`/${house.id}`)) ?? null;
    if (path.startsWith('/getPropertyAvailability/')) return { blocked: [] };
    return houses;
  });
  setWindow(390, 1);
});
afterAll(() => Dimensions.set({ window: ORIGINAL }));

const widthOf = (id: string) => StyleSheet.flatten(screen.getByTestId(`home-house:${id}`).props.style).width as number;

describe('megamenù', () => {
  it('ha Cerca, Eventi, Palermo e Profilo come pulsanti con la tavola e il titolo', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    await screen.findByTestId('home-menu');
    for (const [key, label] of [['search', 'Search'], ['events', 'Events'], ['guide', 'Palermo'], ['profile', 'Profile']]) {
      const tile = screen.getByTestId(`home-menu:${key}`);
      expect(tile).toBeOnTheScreen();
      // Nessuna anteprima né frase: l'etichetta accessibile è il solo titolo.
      expect(tile.props.accessibilityLabel).toBe(label);
    }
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

  it('Eventi apre la scheda Eventi, Cerca la ricerca delle case, con la scheda selezionata', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    await userEvent.press(await screen.findByTestId('home-menu:events'));
    expect(await screen.findByTestId('route:(tabs)/eventi')).toBeOnTheScreen();
    expect(screen).toHavePathname('/eventi');
    expect(screen.getByRole('tab', { name: 'Events' })).toBeSelected();

    await userEvent.press(screen.getByRole('tab', { name: 'Explore' }));
    await userEvent.press(await screen.findByTestId('home-menu:search'));
    expect(await screen.findByTestId('route:(tabs)/soggiorni')).toBeOnTheScreen();
    expect(screen.getByRole('tab', { name: 'Search' })).toBeSelected();
  });

  it('Palermo apre la scheda Palermo, Profilo la scheda Profilo', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    await userEvent.press(await screen.findByTestId('home-menu:guide'));
    expect(await screen.findByTestId('route:(tabs)/guida')).toBeOnTheScreen();
    expect(screen).toHavePathname('/guida');
    expect(screen.getByRole('tab', { name: 'Palermo' })).toBeSelected();

    await userEvent.press(screen.getByRole('tab', { name: 'Explore' }));
    await userEvent.press(await screen.findByTestId('home-menu:profile'));
    expect(await screen.findByTestId('route:(tabs)/profilo')).toBeOnTheScreen();
    expect(screen.getByRole('tab', { name: 'Profile' })).toBeSelected();
  });

  it.each([
    [320, 1, 134], // due colonne anche a 320 dp, 2 × 2: (280 - 12) / 2
    [320, 1.3, 280], // con il testo grande si impilano, a tutta larghezza
    [437, 1.5, 192],
    [840, 1, 191], // un tablet: i quattro in una sola fila, (800 - 36) / 4
  ])('finestra %i dp, testo %sx: pulsanti larghi %i', async (width, fontScale, expected) => {
    setWindow(width, fontScale);
    await renderRouter('./src/app', { initialUrl: '/' });
    const events = await screen.findByTestId('home-menu:events');
    expect(StyleSheet.flatten(events.props.style).width).toBe(expected);
    for (const key of ['search', 'guide', 'profile']) {
      expect(StyleSheet.flatten(screen.getByTestId(`home-menu:${key}`).props.style).width).toBe(expected);
    }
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

describe('slider della home', () => {
  it('gli eventi in primo piano stanno sotto il megamenù, con il rimando a tutti gli eventi', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    expect(await screen.findByTestId('home-events')).toBeOnTheScreen();
    expect(screen.getByText('Featured events')).toBeOnTheScreen();
    await userEvent.press(await screen.findByRole('button', { name: /Tonight concert/ }));
    expect(await screen.findByTestId('route:eventi/[id]')).toBeOnTheScreen();
  });

  it('«Tutti gli eventi» apre la scheda Eventi', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    await userEvent.press(await screen.findByTestId('home-events-all'));
    expect(await screen.findByTestId('route:(tabs)/eventi')).toBeOnTheScreen();
  });

  it('senza eventi da mostrare la sezione non c’è', async () => {
    mockEvents = [];
    await renderRouter('./src/app', { initialUrl: '/' });
    await screen.findByTestId('property-card:uno');
    expect(screen.queryByTestId('home-events')).toBeNull();
  });

  it('Esplora Palermo: i sei mondi in una fila che scorre, un tocco apre il mondo', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    expect(await screen.findByText('Explore Palermo')).toBeOnTheScreen();
    for (const id of ['aeroporto', 'spiagge', 'cibo', 'musei', 'gite', 'numeri']) {
      expect(screen.getByTestId(`home-discover:${id}`)).toBeOnTheScreen();
    }
    await userEvent.press(screen.getByTestId('home-discover:spiagge'));
    await waitFor(() => expect(screen).toHavePathname('/guida/spiagge'));
  });

  it('«Tutta la guida» apre la scheda Palermo', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    await userEvent.press(await screen.findByTestId('home-discover-all'));
    expect(await screen.findByTestId('route:(tabs)/guida')).toBeOnTheScreen();
    expect(screen.getByRole('tab', { name: 'Palermo' })).toBeSelected();
  });

  it('sono tra il megamenù e le case', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    await screen.findByTestId('property-card:uno');
    const order: string[] = [];
    const wanted = ['home-menu', 'home-events', 'home-discover', 'home-houses'];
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
});

describe('blocchi tolti dalla home', () => {
  it('niente conteggio, sei pulsanti grandi della Guida, zone o «perché prenotare qui»', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    await screen.findByTestId('property-card:uno');
    expect(screen.queryByTestId('guide-tiles')).toBeNull();
    expect(screen.queryByText(/^Scopri Palermo|Discover Palermo/)).toBeNull();
    expect(screen.queryByText(/Why book|Browse by|homes? available|3 homes/i)).toBeNull();
  });

  it('la Guida e gli eventi restano anche nella barra', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    await screen.findByTestId('property-card:uno');
    expect(screen.getByRole('tab', { name: 'Palermo' })).toBeOnTheScreen();
    expect(screen.getByRole('tab', { name: 'Events' })).toBeOnTheScreen();
  });
});
