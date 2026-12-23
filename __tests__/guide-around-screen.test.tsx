// «Intorno a me»: permesso solo al tocco, alternativa dal centro, elenco che resta durante
// l'aggiornamento, e la posizione che non esce dalla memoria. Rotte vere, telefono in inglese,
// `expo-location` finto sotto l'adattatore vero.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, userEvent, within } from '@testing-library/react-native';
import * as Location from 'expo-location';
import { renderRouter, screen } from 'expo-router/testing-library';
import { httpsCallable } from 'firebase/functions';
import { createTranslator } from 'use-intl';

import { getJson, getJsonOrNull, request } from '@/api/http';
import { STORIES } from '@/features/walk/stories';
import { appCatalogs } from '@/i18n/messages';

jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), useFonts: () => [true, null] }));
jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default);
jest.setTimeout(30_000);
jest.mock('@/api/http', () => {
  const never = () => new Promise(() => undefined);
  return { ...jest.requireActual('@/api/http'), request: jest.fn(never), getJson: jest.fn(never), getJsonOrNull: jest.fn(never) };
});
jest.mock('firebase/functions', () => ({ getFunctions: () => ({}), httpsCallable: jest.fn(() => jest.fn(() => new Promise(() => undefined))) }));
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
jest.mock('expo-location', () => ({
  Accuracy: { High: 4 },
  PermissionStatus: { UNDETERMINED: 'undetermined' },
  getForegroundPermissionsAsync: jest.fn(),
  requestForegroundPermissionsAsync: jest.fn(),
  hasServicesEnabledAsync: jest.fn(async () => true),
  getCurrentPositionAsync: jest.fn(),
  getLastKnownPositionAsync: jest.fn(async () => null),
  watchPositionAsync: jest.fn(),
}));

const read = jest.mocked(Location.getForegroundPermissionsAsync);
const ask = jest.mocked(Location.requestForegroundPermissionsAsync);
const position = jest.mocked(Location.getCurrentPositionAsync);
const response = (granted: boolean, status: string, canAskAgain = true) => ({ granted, status, canAskAgain }) as unknown as Location.LocationPermissionResponse;
const fix = (latitude: number, longitude: number) => ({ coords: { latitude, longitude } }) as unknown as Location.LocationObject;

// Una posizione riconoscibile (arrotondata: 38.1163, 13.3617), a pochi metri dai Quattro Canti.
const HERE = fix(38.116277, 13.361723);
const SECRET = /38\.1162|38\.1163|13\.3617/;

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  read.mockResolvedValue(response(false, 'undetermined'));
  ask.mockResolvedValue(response(true, 'granted'));
  position.mockResolvedValue(HERE);
});

const open = async (url = '/guida/intorno') => {
  await renderRouter('./src/app', { initialUrl: url });
  return screen;
};
const locate = async () => userEvent.press(await screen.findByTestId('around-locate'));
const rows = () => screen.queryAllByTestId(/^around-row:/);

it('dalla scheda Palermo si apre la schermata, senza toccare la posizione prima', async () => {
  await open('/guida');
  const door = await screen.findByTestId('guide-around');
  expect(read).not.toHaveBeenCalled();
  expect(ask).not.toHaveBeenCalled();
  await userEvent.press(door);
  expect(await screen.findByTestId('route:guida/intorno')).toBeOnTheScreen();
  expect(screen).toHavePathname('/guida/intorno');
  expect(await screen.findByTestId('around-locate')).toBeOnTheScreen();
  expect(ask).not.toHaveBeenCalled();
  expect(position).not.toHaveBeenCalled();
});

it('dopo il tocco chiede il permesso e mette in ordine, senza ascolto continuo', async () => {
  await open();
  await locate();
  expect(await screen.findByTestId('around-count')).toHaveTextContent(/within 1 km/);
  expect(ask).toHaveBeenCalledTimes(1);
  expect(screen.getByTestId('around-from')).toHaveTextContent('Distances from your location');
  expect(rows()).toHaveLength(20);
  expect(screen.getByTestId('around-more')).toBeOnTheScreen();
  expect(Location.watchPositionAsync).not.toHaveBeenCalled();
});

it('permesso negato: si parte dai Quattro Canti, e lo si dice', async () => {
  ask.mockResolvedValue(response(false, 'denied', false));
  await open();
  await locate();
  await userEvent.press(await screen.findByTestId('around-center'));
  expect(screen.getByTestId('around-from')).toHaveTextContent('Distances from Quattro Canti, in the centre');
  expect(rows().length).toBeGreaterThan(0);
  expect(position).not.toHaveBeenCalled();
});

it('se l’aggiornamento fallisce l’elenco resta, con l’avviso', async () => {
  read.mockResolvedValue(response(true, 'granted'));
  await open();
  await screen.findByTestId('around-count');
  position.mockRejectedValueOnce(new Error('no signal'));
  await userEvent.press(screen.getByTestId('around-refresh'));
  expect(await screen.findByText('Your location is not available.')).toBeOnTheScreen();
  expect(rows()).toHaveLength(20);
});

it('lontano da Palermo dice qual è la cosa più vicina e offre il centro', async () => {
  read.mockResolvedValue(response(true, 'granted'));
  position.mockResolvedValue(fix(37.5023, 15.0873));
  await open();
  expect(await screen.findByTestId('around-far')).toHaveTextContent(/\d+\.\d km away/);
  expect(rows()).toHaveLength(0);
  await userEvent.press(screen.getByTestId('around-far-center'));
  expect(await screen.findByTestId('around-count')).toBeOnTheScreen();
});

it('filtra le curiosità: si leggono lì, con fonte, e portano alla scheda del luogo', async () => {
  read.mockResolvedValue(response(true, 'granted'));
  await open();
  await screen.findByTestId('around-count');
  await userEvent.press(screen.getByTestId('around-filters'));
  const sheet = within(screen.getByTestId('around-sheet'));
  await userEvent.press(sheet.getByTestId('around-kind:stories'));
  expect(sheet.queryByTestId('around-open-now')).toBeNull();
  await userEvent.press(sheet.getByRole('button', { name: /^Show \d+ results$/ }));
  expect(screen.getByTestId('around-count')).toHaveTextContent(/^0 places · \d+ stories/);
  expect(screen.queryAllByTestId(/^around-row:place:/)).toHaveLength(0);
  expect(screen.getAllByTestId(/^around-source:/).length).toBeGreaterThan(0);

  const linked = STORIES.find((story) => screen.queryByTestId(`around-place-link:${story.id}`))!;
  expect(linked).toBeDefined();
  await userEvent.press(screen.getByTestId(`around-place-link:${linked.id}`));
  expect(screen).toHavePathname(`/guida/luogo/${linked.placeId}`);
});

it('mappa e «Portami qui»: la posizione non finisce in memoria salvata, log, rete o rotte', async () => {
  const logs = (['log', 'info', 'warn', 'error', 'debug'] as const).map((level) => jest.spyOn(console, level));
  const network = jest.spyOn(globalThis, 'fetch');
  const save = jest.spyOn(AsyncStorage, 'setItem');
  await open();
  await locate();
  await screen.findByTestId('around-count');
  read.mockResolvedValue(response(true, 'granted'));
  await userEvent.press(screen.getByTestId('around-refresh'));
  await screen.findByTestId('around-count');
  expect(position).toHaveBeenCalledTimes(2);
  await userEvent.press(screen.getByRole('tab', { name: 'Map' }));
  const map = screen.getByTestId('webview');
  // La posizione non è una puntina e non entra nella pagina: si inietta a parte.
  expect(String(map.props.source.html)).not.toContain('"id":"me"');
  const [first] = [...String(map.props.source.html).matchAll(/"id":"((?:place|story):[^"]+)"/g)].map((match) => match[1]);
  await act(async () => map.props.onMessage({ nativeEvent: { data: JSON.stringify({ type: 'pin', id: first }) } }));
  await userEvent.press(screen.getByTestId(`around-take:${first}`));
  expect(screen).toHavePathname('/mappa');

  const leaked = [...logs.flatMap((spy) => spy.mock.calls), ...network.mock.calls, ...[request, getJson, getJsonOrNull].flatMap((fn) => jest.mocked(fn).mock.calls), ...jest.mocked(httpsCallable).mock.results.flatMap((result) => (result.value as jest.Mock).mock.calls), ...save.mock.calls, (screen as unknown as { getPathnameWithParams(): string }).getPathnameWithParams(), await AsyncStorage.getAllKeys()];
  expect(JSON.stringify(leaked)).not.toMatch(SECRET);
  for (const spy of [...logs, network, save]) spy.mockRestore();
});

it('in mappa «Mostra altri» aggiunge puntine, le stesse dell’elenco', async () => {
  read.mockResolvedValue(response(true, 'granted'));
  await open();
  await screen.findByTestId('around-count');
  await userEvent.press(screen.getByRole('tab', { name: 'Map' }));
  const pins = () => new Set([...String(screen.getByTestId('webview').props.source.html).matchAll(/"id":"((?:place|story):[^"]+)"/g)].map((match) => match[1])).size;
  expect(pins()).toBe(20);
  await userEvent.press(screen.getByTestId('around-more'));
  expect(pins()).toBe(40);
});

it.each([
  [1, '1 miejsce · 1 ciekawostka'],
  [2, '2 miejsca · 2 ciekawostki'],
  [5, '5 miejsc · 5 ciekawostek'],
  [22, '22 miejsca · 22 ciekawostki'],
])('plurali polacchi: %d', (n, text) => {
  const t = createTranslator({ locale: 'pl', messages: { guide: appCatalogs.guide.pl } as never }) as unknown as (key: string, values: object) => string;
  expect(t('guide.around.count', { places: n, stories: n, radius: '1 km' })).toBe(`${text} w promieniu 1 km`);
});
