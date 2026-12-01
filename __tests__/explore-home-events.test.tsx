// La home con gli eventi in primo piano: dopo le prime due case, con il rimando alla scheda
// Eventi, e mai un buco o un errore se gli eventi non arrivano.
import { userEvent } from '@testing-library/react-native';
import { renderRouter, screen, waitFor } from 'expo-router/testing-library';

import { makeEvent } from './fixtures/events';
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

const houses = ['uno', 'due', 'tre'].map((id) => makeProperty({ id, title: { it: `Casa ${id}`, en: `House ${id}` }, zone: 'Palermo — Kalsa' }));
// Relativi all'ora della prova: gli eventi in primo piano sono quelli di oggi e dei prossimi giorni.
const inHours = (hours: number) => Date.now() + hours * 3_600_000;
let events: unknown = [];
let eventsFail = false;

function testIdsInOrder(wanted: string[]): string[] {
  const found: string[] = [];
  const visit = (node: unknown): void => {
    if (!node || typeof node !== 'object') return;
    const element = node as { props?: { testID?: string }; children?: unknown[] | null };
    const id = element.props?.testID;
    if (id && wanted.includes(id) && !found.includes(id)) found.push(id);
    (element.children ?? []).forEach(visit);
  };
  const tree = screen.toJSON();
  (Array.isArray(tree) ? tree : [tree]).forEach(visit);
  return found;
}

beforeEach(() => {
  events = [makeEvent({ id: 'festa', title: { it: 'Festa in piazza', en: 'Square party' }, startAt: inHours(3), endAt: inHours(5) })];
  eventsFail = false;
  mockBackend.mockReset();
  mockBackend.mockImplementation(async (path) => {
    if (path.startsWith('/searchProperties')) return houses;
    if (path.startsWith('/listEvents')) {
      if (eventsFail) throw new TypeError('Network request failed');
      return events;
    }
    throw new Error(`percorso non previsto: ${path}`);
  });
});

describe('Home con gli eventi in primo piano', () => {
  it('la Guida di Palermo sta dopo le prime due case, prima degli eventi, e apre il suo mondo', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    expect(await screen.findByTestId('home-discover')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Discover Palermo' })).toBeOnTheScreen();
    expect(screen.getByTestId('guide-tiles')).toBeOnTheScreen();
    const order = ['search-pill', 'property-card:uno', 'property-card:due', 'home-discover', 'home-events', 'property-card:tre'];
    await screen.findByTestId('home-events');
    expect(testIdsInOrder(order)).toEqual(order);
    await userEvent.press(screen.getByTestId('guide-tile:cibo'));
    await waitFor(() => expect(screen).toHavePathname('/guida/cibo'));
  });

  it('lo slider sta dopo le prime due case e il titolo è in testa alla sezione', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    expect(await screen.findByTestId('home-events')).toBeOnTheScreen();
    expect(screen.getByText('Square party')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Featured events' })).toBeOnTheScreen();
    expect(testIdsInOrder(['search-pill', 'property-card:uno', 'property-card:due', 'home-events', 'property-card:tre'])).toEqual([
      'search-pill',
      'property-card:uno',
      'property-card:due',
      'home-events',
      'property-card:tre',
    ]);
  });

  it('«Tutti gli eventi» porta alla scheda Eventi', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    await userEvent.press(await screen.findByTestId('home-events-all'));
    await waitFor(() => expect(screen).toHavePathname('/eventi'));
  });

  it('una scheda dello slider apre l\'evento', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    await userEvent.press(await screen.findByRole('button', { name: /Square party/ }));
    await waitFor(() => expect(screen).toHavePathname('/eventi/festa'));
  });

  it('senza eventi non c\'è la sezione, e le case restano tutte', async () => {
    events = [];
    await renderRouter('./src/app', { initialUrl: '/' });
    expect(await screen.findByTestId('property-card:tre')).toBeOnTheScreen();
    expect(screen.queryByTestId('home-events')).toBeNull();
  });

  it('se gli eventi non arrivano la home non mostra errori', async () => {
    eventsFail = true;
    await renderRouter('./src/app', { initialUrl: '/' });
    expect(await screen.findByTestId('property-card:tre')).toBeOnTheScreen();
    expect(screen.queryByTestId('home-events')).toBeNull();
    expect(screen.queryByText(/Riprova|Try again|connessione|connection/i)).toBeNull();
  });
});
