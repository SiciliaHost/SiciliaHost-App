// La mappa di un luogo dentro l'app (/mappa): posizione solo dopo il tocco, distanza, mezzi, e Google
// Maps soltanto come link in fondo. Le rotte sono quelle vere; il telefono di prova è in inglese.
import { act, userEvent } from '@testing-library/react-native';
import { renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { AppState, Linking } from 'react-native';

import { CATALOG } from '@/features/guide/catalog/data';
import { googleMapsUrl, placeMapHref } from '@/features/map';
import { askPermission, readPermission, readPosition } from '@/features/transit/location';

jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), useFonts: () => [true, null] }));
jest.setTimeout(30_000);
jest.mock('@/api/http', () => {
  const never = () => new Promise(() => undefined);
  return { ...jest.requireActual('@/api/http'), request: never, getJson: never, getJsonOrNull: never };
});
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
jest.mock('@/features/transit/location', () => {
  class LocationError extends Error {
    reason: string;
    constructor(reason: string) {
      super(reason);
      this.reason = reason;
    }
  }
  return { LocationError, readPermission: jest.fn(), askPermission: jest.fn(), readPosition: jest.fn() };
});

const permission = jest.mocked(readPermission);
const ask = jest.mocked(askPermission);
const position = jest.mocked(readPosition);
const openURL = jest.spyOn(Linking, 'openURL');

const MASSIMO = '/mappa?name=Teatro%20Massimo&lat=38.1203&lng=13.3573&address=Piazza%20Verdi';
const open = (url = MASSIMO) => renderRouter('./src/app', { initialUrl: url });

beforeEach(() => {
  jest.clearAllMocks();
  openURL.mockResolvedValue(undefined);
  permission.mockResolvedValue('undetermined');
  ask.mockResolvedValue('granted');
  position.mockResolvedValue({ lat: 38.1158, lng: 13.3615 });
});

describe('indirizzi', () => {
  it('placeMapHref porta nome, punto e indirizzo; Google Maps riceve solo la meta', () => {
    expect(placeMapHref({ name: 'X', lat: 38.1, lng: 13.3 })).toEqual({ pathname: '/mappa', params: { name: 'X', lat: '38.1', lng: '13.3' } });
    expect(googleMapsUrl({ lat: 38.1, lng: 13.3 })).toBe('https://www.google.com/maps/dir/?api=1&destination=38.1,13.3');
  });
});

describe('/mappa', () => {
  it('mostra il luogo e spiega a cosa serve la posizione, senza chiederla da sola', async () => {
    await open();
    expect(await screen.findByTestId('route:mappa')).toBeOnTheScreen();
    expect(screen.getByText('Teatro Massimo')).toBeOnTheScreen();
    expect(screen.getByText('Piazza Verdi')).toBeOnTheScreen();
    expect(screen.getByTestId('webview').props.source.html).toContain('"mode":"place"');
    expect(await screen.findByText(/only used for this map/)).toBeOnTheScreen();
    expect(ask).not.toHaveBeenCalled();
    expect(position).not.toHaveBeenCalled();
  });

  it('il nome di un luogo della guida apre la sua scheda; un punto qualsiasi no', async () => {
    const place = CATALOG[0];
    await open(`/mappa?name=${encodeURIComponent(place.name)}&lat=${place.coordinates.lat}&lng=${place.coordinates.lng}`);
    await userEvent.press(await screen.findByTestId('place-map-link'));
    expect(screen).toHavePathname(`/guida/luogo/${place.id}`);
    await screen.unmount();
    await open('/mappa?name=Casa&lat=38.1&lng=13.3');
    expect(await screen.findByTestId('route:mappa')).toBeOnTheScreen();
    expect(screen.queryByTestId('place-map-link')).toBeNull();
  });

  it('«Mostra dove sono» chiede il permesso e dà distanza e tempo a piedi', async () => {
    await open();
    await userEvent.press(await screen.findByRole('button', { name: 'Show where I am' }));
    expect(ask).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('620 m from you')).toBeOnTheScreen();
    expect(screen.getByText(/About 11 min on foot/)).toBeOnTheScreen();
  });

  it('da lontano resta la distanza, senza un tempo a piedi inutile', async () => {
    permission.mockResolvedValue('granted');
    position.mockResolvedValue({ lat: 38.0375, lng: 12.5875 });
    await open();
    expect(await screen.findByText(/^68 km from you$/)).toBeOnTheScreen();
    expect(screen.queryByText(/on foot/)).toBeNull();
  });

  it('permesso negato: il luogo resta e si può riprovare', async () => {
    ask.mockResolvedValue('denied');
    await open();
    await userEvent.press(await screen.findByTestId('place-map-locate'));
    expect(await screen.findByText(/only shows the place/)).toBeOnTheScreen();
    expect(screen.getByTestId('webview')).toBeOnTheScreen();
    expect(screen.getByTestId('place-map-locate')).toBeOnTheScreen();
  });

  it('posizione bloccata: porta alle Impostazioni e al ritorno rilegge il permesso', async () => {
    const listeners: ((state: string) => void)[] = [];
    const listen = jest.spyOn(AppState, 'addEventListener').mockImplementation(((_event: string, next: (state: string) => void) => {
      listeners.push(next);
      return { remove: () => undefined };
    }) as never);
    try {
      permission.mockResolvedValue('blocked');
      await open();
      expect(await screen.findByRole('button', { name: 'Open Settings' })).toBeOnTheScreen();
      permission.mockResolvedValue('granted');
      await act(async () => listeners.forEach((next) => next('active')));
      expect(await screen.findByText('620 m from you')).toBeOnTheScreen();
    } finally {
      // Non mockRestore: in jest AppState è già finto e perderebbe `remove`.
      listen.mockImplementation((() => ({ remove: () => undefined })) as never);
    }
  });

  it('bus e tram restano nell’app; Google Maps si apre solo dal link in fondo', async () => {
    await open();
    await userEvent.press(await screen.findByTestId('place-map-google'));
    expect(openURL).toHaveBeenCalledWith('https://www.google.com/maps/dir/?api=1&destination=38.1203,13.3573');
    await userEvent.press(screen.getByTestId('place-map-transit'));
    await waitFor(() => expect(screen).toHavePathname('/guida/partenze'));
    expect(openURL).toHaveBeenCalledTimes(1);
  });

  it('fuori dalla zona servita niente «Bus e tram»', async () => {
    await open('/mappa?name=Segesta&lat=37.9414&lng=12.8325');
    expect(await screen.findByTestId('route:mappa')).toBeOnTheScreen();
    expect(screen.queryByTestId('place-map-transit')).toBeNull();
  });

  it('senza coordinate valide non inventa un punto', async () => {
    await open('/mappa?name=Boh&lat=ciao&lng=13');
    expect(await screen.findByText('Place not found')).toBeOnTheScreen();
    expect(screen.queryByTestId('webview')).toBeNull();
  });
});
