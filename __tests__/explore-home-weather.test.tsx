// La home con il meteo: un chip accanto alla ricerca (icona e gradi), sopra le case, che non blocca
// mai la home. L’attribuzione a MET Norway sta in fondo, solo se il meteo c’è.
import { renderRouter, screen } from 'expo-router/testing-library';

import type { Forecast } from '@/features/explore/weather/forecast';

import { makeProperty } from './explore-fixtures';

jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), useFonts: () => [true, null] }));

const mockWeather = jest.fn<Promise<Forecast | null>, []>();
jest.mock('@/features/explore/weather/source', () => ({ weather: { get: () => mockWeather() } }));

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

const FORECAST: Forecast = {
  current: { temperature: 21, sky: 'clear', night: false },
  today: { date: '2026-12-01', min: 14, max: 22, sky: 'clear' },
  next: [
    { date: '2026-12-02', min: 13, max: 20, sky: 'cloudy' },
    { date: '2026-12-03', min: 12, max: 19, sky: 'rain' },
    { date: '2026-12-04', min: 11, max: 18, sky: 'clear' },
  ],
  updatedAt: null,
};

// Gli identificativi di prova, nell'ordine in cui compaiono nell'albero (cioè sullo schermo).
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
  mockWeather.mockReset();
  mockBackend.mockReset();
  mockBackend.mockImplementation(async (path) =>
    path.startsWith('/listEvents') ? [] : [makeProperty({ id: 'kalsa', title: { it: 'Casa alla Kalsa', en: 'Kalsa house' }, zone: 'Palermo — Kalsa' })]
  );
});

describe('Home con il meteo', () => {
  it('il chip sta dopo la ricerca e prima delle case, con la temperatura', async () => {
    mockWeather.mockResolvedValue(FORECAST);
    await renderRouter('./src/app', { initialUrl: '/' });
    const weather = await screen.findByTestId('weather');
    const card = await screen.findByTestId('property-card:kalsa');
    const order = testIdsInOrder(['search-pill', 'weather', 'property-card:kalsa']);
    expect(order).toEqual(['search-pill', 'weather', 'property-card:kalsa']);
    expect(weather).toBeOnTheScreen();
    expect(card).toBeOnTheScreen();
    expect(screen.getByText('21°')).toBeOnTheScreen();
    // Niente scheda: né minime e massime a vista né i giorni dopo.
    expect(screen.queryByText(/Min 14|Max 22/)).toBeNull();
    expect(String(weather.props.accessibilityLabel)).toBe('Weather in Palermo: now 21 degrees, Clear. Today low 14, high 22.');
  });

  it('l’attribuzione è in fondo alla home, dopo le case', async () => {
    mockWeather.mockResolvedValue(FORECAST);
    await renderRouter('./src/app', { initialUrl: '/' });
    await screen.findByTestId('weather');
    await screen.findByTestId('property-card:kalsa');
    expect(screen.getByText('Data: MET Norway')).toBeOnTheScreen();
    expect(testIdsInOrder(['property-card:kalsa', 'weather-credit'])).toEqual(['property-card:kalsa', 'weather-credit']);
  });

  it('senza meteo la home mostra comunque le case, senza errori', async () => {
    mockWeather.mockResolvedValue(null);
    await renderRouter('./src/app', { initialUrl: '/' });
    expect(await screen.findByTestId('property-card:kalsa')).toBeOnTheScreen();
    expect(screen.queryByTestId('weather')).toBeNull();
    expect(screen.queryByTestId('weather-credit')).toBeNull();
    expect(screen.getByTestId('route:(tabs)/index')).toBeOnTheScreen();
  });

  it('con il meteo ancora in attesa la home non aspetta: le case ci sono', async () => {
    mockWeather.mockReturnValue(new Promise(() => undefined));
    await renderRouter('./src/app', { initialUrl: '/' });
    expect(await screen.findByTestId('property-card:kalsa')).toBeOnTheScreen();
    expect(screen.getByTestId('weather-loading')).toBeOnTheScreen();
  });
});
