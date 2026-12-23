// La schermata /cammina nei suoi stati, l'avvio dai tre punti, il ritorno alla passeggiata e l'arrivo
// alla fermata, con le rotte vere. I moduli nativi della guida sono i finti di `walk-runtime-fakes`.
import { act, fireEvent, userEvent } from '@testing-library/react-native';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { renderRouter, screen, waitFor } from 'expo-router/testing-library';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert, AppState } from 'react-native';

import { walkController } from '@/features/walk/runtime/instance';

import { stop, trace } from './walk-engine-helpers';
import type { fakeDeps } from './walk-runtime-fakes';

jest.setTimeout(30_000);
jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), useFonts: () => [true, null] }));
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
jest.mock('@/features/transit/location', () => ({
  LocationError: class extends Error {},
  readPermission: async () => 'undetermined',
  askPermission: async () => 'undetermined',
  readPosition: () => new Promise(() => undefined),
}));
jest.mock('@/features/walk/runtime/expo', () => {
  const fakes = (jest.requireActual('./walk-runtime-fakes') as { fakeDeps: typeof fakeDeps }).fakeDeps();
  const { location, notifications, speech, preferences, whenForeground, isForeground } = fakes.deps;
  return { WALK_TASK: 'sh.walk.location', toFix: (x: unknown) => x, location, notifications, speech, preferences, whenForeground, isForeground, fakes };
});
jest.mock('expo-keep-awake', () => ({ activateKeepAwakeAsync: jest.fn(async () => undefined), deactivateKeepAwake: jest.fn(async () => undefined) }));
const mockTaps: ((response: unknown) => void)[] = [];
jest.mock('expo-notifications', () => ({
  getLastNotificationResponse: jest.fn(() => null),
  clearLastNotificationResponse: jest.fn(),
  addNotificationResponseReceivedListener: jest.fn((listener: (response: unknown) => void) => {
    mockTaps.push(listener);
    return { remove: () => mockTaps.splice(mockTaps.indexOf(listener), 1) };
  }),
}));

const fakes = (jest.requireMock('@/features/walk/runtime/expo') as { fakes: ReturnType<typeof fakeDeps> }).fakes;
const hidden = { includeHiddenElements: true };
const open = (url: string) => renderRouter('./src/app', { initialUrl: url });
const MASSIMO = stop('teatro-massimo');
const CANTI = stop('quattro-canti');
const MAPPA = `/mappa?name=${encodeURIComponent(CANTI.name)}&lat=${CANTI.lat}&lng=${CANTI.lng}`;

/** Avvia senza passare dai pulsanti. */
const start = (kind: 'place' | 'transit-stop' = 'place') =>
  act(async () => {
    await walkController.start({
      kind,
      language: 'en',
      stops: [CANTI],
      ...(kind === 'transit-stop' ? { destination: { name: 'Mondello', lat: 38.2036, lng: 13.3236 } } : {}),
    });
  });

/** Cammina lungo il percorso calcolato. */
const walk = (untilM?: number) =>
  act(async () => {
    const plan = walkController.getSnapshot().walk!.plan;
    for (const fix of trace(plan.path, untilM ?? plan.meters, { accuracyM: 3 }, fakes.clock.now)) {
      fakes.clock.now = fix.at;
      await walkController.handleFixes([fix]);
    }
  });

const html = () => screen.getByTestId('webview').props.source.html as string;

/** Chi ascolta il passaggio in primo piano o in background. */
const appListeners = new Set<(state: string) => void>();

beforeEach(async () => {
  appListeners.clear();
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    appListeners.add(listener as (state: string) => void);
    return { remove: () => appListeners.delete(listener as (state: string) => void) } as ReturnType<typeof AppState.addEventListener>;
  });
  await walkController.end();
  jest.clearAllMocks();
  fakes.clock.now = 1_000_000;
  fakes.clock.foreground = true;
  fakes.location.here = { lat: MASSIMO.lat, lng: MASSIMO.lng, accuracyM: 5, at: 1_000_000 };
  fakes.location.requestPermission.mockResolvedValue('granted');
  fakes.location.hasPermission.mockResolvedValue(true);
  fakes.location.servicesEnabled.mockResolvedValue(true);
  fakes.notifications.prepare.mockResolvedValue(true);
  delete fakes.preferences.stored.notificationsTold;
  fakes.notifications.shade.clear();
});

// Per primo: finché non si è mai partiti non c'è nessuna passeggiata in memoria.
describe('senza passeggiata', () => {
  it('senza passeggiata lo dice e propone i percorsi', async () => {
    await open('/cammina');
    expect(await screen.findByText('No walk in progress')).toBeOnTheScreen();
    expect(screen.getByTestId('route:cammina')).toBeOnTheScreen();
  });

});

describe('avvio dai tre punti', () => {
  it('da /mappa: il permesso si chiede solo dopo il tocco, poi si apre la guida', async () => {
    await open(MAPPA);
    const button = await screen.findByTestId('place-map-walk');
    expect(fakes.location.requestPermission).not.toHaveBeenCalled();
    await userEvent.press(button);
    expect(await screen.findByTestId('route:cammina')).toBeOnTheScreen();
    expect(screen).toHavePathname('/cammina');
    expect(fakes.location.start).toHaveBeenCalledTimes(1);
  });

  it('permesso negato per sempre: si resta sulla mappa, con il motivo e le Impostazioni', async () => {
    fakes.location.requestPermission.mockResolvedValue('blocked');
    await open(MAPPA);
    await userEvent.press(await screen.findByTestId('place-map-walk'));
    expect(await screen.findByText(/Location is blocked/)).toBeOnTheScreen();
    expect(screen.getByTestId('place-map-walk-settings')).toBeOnTheScreen();
    expect(screen).toHavePathname('/mappa');
  });

  it('fuori dalla zona: niente pulsante, un messaggio chiaro', async () => {
    await open('/mappa?name=Cefalu&lat=38.04&lng=14.02');
    expect(await screen.findByTestId('place-map-walk-area')).toBeOnTheScreen();
    expect(screen.queryByTestId('place-map-walk')).toBeNull();
  });

  it('da un percorso a tappe: parte il tour intero', async () => {
    await open('/guida/percorsi/barocco');
    await userEvent.press(await screen.findByTestId('route-walk'));
    expect(await screen.findByTestId('route:cammina')).toBeOnTheScreen();
    expect(walkController.getSnapshot().kind).toBe('tour');
    expect(walkController.getSnapshot().walk!.plan.stops[0].id).toBe('quattro-canti');
  });
});

describe('/cammina', () => {
  it('indicazione, mappa, mancante, meta, Cactus e attribuzione; la mappa non si ricarica camminando', async () => {
    await open('/cammina');
    await start();
    expect(await screen.findByTestId('walk-instruction')).toBeOnTheScreen();
    expect(screen.getByText(/^(Head along |Follow the route)/)).toBeOnTheScreen();
    expect(screen.getByTestId('walk-remaining')).toHaveTextContent(/min · .* on foot/);
    expect(screen.getByText(CANTI.name)).toBeOnTheScreen();
    expect(screen.getByText(/© OpenStreetMap contributors/)).toBeOnTheScreen();
    expect(screen.getByTestId('walk-cactus-guide', hidden)).toBeTruthy();
    expect(activateKeepAwakeAsync).toHaveBeenCalled();
    const page = html();
    expect(page).toContain('"mode":"walk"');
    await walk(300);
    expect(html()).toBe(page);
    expect(screen.getByTestId('walk-distance')).toBeOnTheScreen();
  });

  it('segnale debole, posizione spenta e permesso tolto: avviso e Cactus smarrito', async () => {
    await open('/cammina');
    await start();
    await act(async () => walkController.handleFixes([{ ...fakes.location.here, accuracyM: 200, at: fakes.clock.now + 1000 }]));
    expect(screen.getByText(/^Weak signal/)).toBeOnTheScreen();
    expect(screen.getByTestId('walk-cactus-lost', hidden)).toBeTruthy();
    fakes.location.servicesEnabled.mockResolvedValue(false);
    await act(async () => walkController.check());
    expect(screen.getByText(/^Location services are off/)).toBeOnTheScreen();
    expect(screen.getByText('Waiting for the GPS signal…')).toBeOnTheScreen();
    fakes.location.hasPermission.mockResolvedValue(false);
    await act(async () => walkController.check());
    expect(screen.getByText(/can no longer read your location/)).toBeOnTheScreen();
  });

  it('notifiche negate: lo dice, e la guida va avanti', async () => {
    fakes.notifications.prepare.mockResolvedValue(false);
    await open('/cammina');
    await start();
    expect(screen.getByTestId('walk-no-notifications')).toBeOnTheScreen();
  });

  it('gli interruttori di voce e curiosità; la carta della curiosità porta a fonte e si chiude', async () => {
    await open('/cammina');
    await start();
    expect(screen.getByTestId('walk-voice').props.value).toBe(false);
    await act(async () => fireEvent(screen.getByTestId('walk-voice'), 'valueChange', true));
    expect(fakes.speech.say).toHaveBeenCalled();
    await act(async () => fireEvent(screen.getByTestId('walk-voice'), 'valueChange', false));
    await walk();
    // Arrivati: la carta non c'è più.
    expect(screen.queryByTestId('walk-story')).toBeNull();
  });

  it('una curiosità a schermo: titolo, testo, fonte e chiusura', async () => {
    await open('/cammina');
    await act(async () => {
      await walkController.start({ kind: 'tour', language: 'en', stops: [CANTI, stop('ballaro')] });
    });
    let seen = false;
    await act(async () => {
      const plan = walkController.getSnapshot().walk!.plan;
      for (const fix of trace(plan.path, plan.meters, { accuracyM: 3 }, fakes.clock.now)) {
        fakes.clock.now = fix.at;
        await walkController.handleFixes([fix]);
        if (walkController.getSnapshot().story) {
          seen = true;
          break;
        }
      }
    });
    expect(seen).toBe(true);
    const { story } = walkController.getSnapshot();
    expect(screen.getByTestId('walk-story')).toBeOnTheScreen();
    expect(screen.getByText(story!.text.en)).toBeOnTheScreen();
    expect(screen.getByTestId('walk-story-source')).toBeOnTheScreen();
    expect(screen.getByTestId('walk-cactus-story', hidden)).toBeTruthy();
    await userEvent.press(screen.getByTestId('walk-story-close'));
    expect(screen.queryByTestId('walk-story')).toBeNull();
  });

  it('«Termina» chiede conferma, poi spegne tutto e lo schermo può spegnersi', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    await open('/cammina');
    await start();
    await userEvent.press(screen.getByTestId('walk-end'));
    expect(walkController.getSnapshot().status).toBe('walking');
    await act(async () => alert.mock.calls[0][2]![1].onPress!());
    expect(await screen.findByText('Guide ended')).toBeOnTheScreen();
    expect(fakes.location.updates).toBe(false);
    expect(deactivateKeepAwake).toHaveBeenCalled();
    alert.mockRestore();
  });

  it('arrivati: il Cactus festeggia', async () => {
    await open('/cammina');
    await start();
    await walk();
    expect(await screen.findByText('You’ve arrived')).toBeOnTheScreen();
    expect(screen.getByTestId('walk-cactus-arrived', hidden)).toBeTruthy();
  });
});

describe('da qualunque schermata', () => {
  it('la pastiglia riporta alla guida e sparisce quando finisce', async () => {
    await open('/esperienze');
    await screen.findByTestId('route:esperienze');
    expect(screen.queryByTestId('walk-pill')).toBeNull();
    await start();
    await userEvent.press(await screen.findByTestId('walk-pill'));
    expect(await screen.findByTestId('route:cammina')).toBeOnTheScreen();
    expect(screen.queryByTestId('walk-pill')).toBeNull();
    await act(async () => router.back());
    expect(await screen.findByTestId('walk-pill')).toBeOnTheScreen();
    await act(async () => walkController.end());
    expect(screen.queryByTestId('walk-pill')).toBeNull();
  });

  it('il tocco su una notifica della guida apre /cammina, una volta sola', async () => {
    await open('/esperienze');
    await screen.findByTestId('route:esperienze');
    await start();
    await act(async () => mockTaps.forEach((tap) => tap({ notification: { request: { content: { data: { walk: true } } } } })));
    expect(screen).toHavePathname('/cammina');
    expect(Notifications.clearLastNotificationResponse).toHaveBeenCalledTimes(1);
    await act(async () => router.back());
    expect(screen).toHavePathname('/esperienze');
  });

  const tapArrival = () => act(async () => mockTaps.forEach((tap) => tap({ notification: { request: { content: { data: { walk: true } } } } })));
  const appState = (next: 'active' | 'background') =>
    act(async () => {
      fakes.clock.foreground = next === 'active';
      appListeners.forEach((listener) => listener(next));
    });

  it.each(['prima il ritorno in primo piano', 'prima il tocco'])('arrivo in background, %s: restano le partenze', async (order) => {
    await open('/esperienze');
    await screen.findByTestId('route:esperienze');
    await start('transit-stop');
    await appState('background');
    await walk();
    expect(screen).toHavePathname('/esperienze');
    expect(fakes.notifications.shade.has('walk-end')).toBe(true);
    if (order === 'prima il tocco') {
      await tapArrival();
      await appState('active');
    } else {
      await appState('active');
      await tapArrival();
    }
    await waitFor(() => expect(screen).toHavePathname('/guida/partenze'));
    await act(async () => router.back());
    expect(screen).toHavePathname('/esperienze');
  });

  it('privacy: la posizione non finisce nei parametri di rotta, sul disco né in rete', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch').mockImplementation(async () => new Response());
    await open('/cammina');
    await start('transit-stop');
    await walk(200);
    expect(screen).toHavePathname('/cammina');
    expect(screen).toHaveSearchParams({});
    await walk();
    await waitFor(() => expect(screen).toHavePathname('/guida/partenze'));
    expect(screen).toHaveSearchParams({ name: 'Mondello', lat: '38.2036', lng: '13.3236' });
    const disk = JSON.stringify(await AsyncStorage.multiGet(await AsyncStorage.getAllKeys()));
    expect(JSON.stringify(fakes.preferences.stored)).not.toMatch(/3[78][.,]\d{2,}|13[.,]\d{3,}/);
    expect(disk).not.toMatch(/3[78][.,]\d{2,}|13[.,]\d{3,}/);
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it('arrivati alla fermata si aprono le partenze verso la meta di partenza', async () => {
    await open('/cammina');
    await start('transit-stop');
    await walk();
    await waitFor(() => expect(screen).toHavePathname('/guida/partenze'));
    expect(await screen.findByText('To Mondello')).toBeOnTheScreen();
    expect(walkController.getSnapshot().departuresFor).toBeNull();
  });
});
