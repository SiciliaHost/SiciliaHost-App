// Il task in background e lo strato sui moduli Expo: stessa istanza della schermata, opzioni degli
// aggiornamenti, e nessuna passeggiata in memoria = si spegne e basta.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';

import '@/features/walk/runtime/task';
import { location, notifications, preferences, WALK_TASK } from '@/features/walk/runtime/expo';
import { walkController } from '@/features/walk/runtime/instance';

import { stop } from './walk-engine-helpers';

jest.mock('expo-task-manager', () => ({ defineTask: jest.fn() }));
jest.mock('expo-location', () => {
  let started = false;
  const origin = { coords: { latitude: 38.12019, longitude: 13.35714, accuracy: 5 }, timestamp: 1_000 };
  return {
    Accuracy: { High: 4 },
    ActivityType: { Fitness: 3 },
    requestForegroundPermissionsAsync: jest.fn(async () => ({ granted: true, canAskAgain: true })),
    requestBackgroundPermissionsAsync: jest.fn(),
    startGeofencingAsync: jest.fn(),
    getForegroundPermissionsAsync: jest.fn(async () => ({ granted: true })),
    hasServicesEnabledAsync: jest.fn(async () => true),
    getCurrentPositionAsync: jest.fn(async () => origin),
    getLastKnownPositionAsync: jest.fn(async () => null),
    startLocationUpdatesAsync: jest.fn(async () => {
      started = true;
    }),
    stopLocationUpdatesAsync: jest.fn(async () => {
      started = false;
    }),
    hasStartedLocationUpdatesAsync: jest.fn(async () => started),
  };
});
jest.mock('expo-notifications', () => ({
  AndroidImportance: { HIGH: 6 },
  setNotificationChannelAsync: jest.fn(async () => null),
  getPermissionsAsync: jest.fn(async () => ({ granted: false, canAskAgain: true })),
  requestPermissionsAsync: jest.fn(async () => ({ granted: true })),
  scheduleNotificationAsync: jest.fn(async () => 'x'),
  dismissNotificationAsync: jest.fn(async () => undefined),
}));
jest.mock('expo-speech', () => ({ speak: jest.fn(), stop: jest.fn(async () => undefined) }));
jest.mock('react-native/Libraries/AppState/AppState', () => ({
  __esModule: true,
  default: { currentState: 'active', addEventListener: jest.fn(() => ({ remove: jest.fn() })) },
}));

// Definito al caricamento del modulo, non dentro un componente.
const defined = jest.mocked(TaskManager.defineTask).mock.calls;
const task = defined[0][1] as (body: { data: unknown; error: unknown }) => Promise<void>;
const fix = (at: number) => ({ coords: { latitude: 38.12, longitude: 13.3575, accuracy: 4 }, timestamp: at });

it('il task è definito una volta, al caricamento', () => {
  expect(defined).toHaveLength(1);
  expect(defined[0][0]).toBe(WALK_TASK);
});

it('senza passeggiata il task ferma gli aggiornamenti rimasti e basta', async () => {
  await Location.startLocationUpdatesAsync(WALK_TASK, {});
  jest.mocked(Location.startLocationUpdatesAsync).mockClear();
  await task({ data: { locations: [fix(2_000)] }, error: null });
  expect(Location.stopLocationUpdatesAsync).toHaveBeenCalledWith(WALK_TASK);
  expect(Location.startLocationUpdatesAsync).not.toHaveBeenCalled();
  expect(walkController.getSnapshot().status).toBe('idle');
});

it('parte col servizio in primo piano, solo col permesso «mentre usi l’app», e il task alimenta la stessa istanza', async () => {
  await expect(walkController.start({ kind: 'place', language: 'en', stops: [stop('quattro-canti')] }, { noticeAccepted: true })).resolves.toEqual({ ok: true });
  // Senza la finestra di Google sulla precisione: chi la rifiutava non poteva più usare la guida.
  expect(Location.getCurrentPositionAsync).toHaveBeenCalledWith({ accuracy: Location.Accuracy.High, mayShowUserSettingsDialog: false });
  expect(Location.startLocationUpdatesAsync).toHaveBeenCalledWith(
    WALK_TASK,
    expect.objectContaining({
      distanceInterval: 0,
      pausesUpdatesAutomatically: false,
      showsBackgroundLocationIndicator: true,
      foregroundService: expect.objectContaining({ notificationTitle: 'Walking guide on', killServiceOnDestroy: true }),
    })
  );
  const options = jest.mocked(Location.startLocationUpdatesAsync).mock.calls[0][1]!;
  expect(Object.keys(options).filter((key) => key.startsWith('deferred'))).toEqual([]);
  expect(Location.requestBackgroundPermissionsAsync).not.toHaveBeenCalled();
  expect(Location.startGeofencingAsync).not.toHaveBeenCalled();

  await task({ data: { locations: [fix(Date.now() + 1000)] }, error: null });
  expect(walkController.getSnapshot().position).toEqual({ lat: 38.12, lng: 13.3575 });

  await walkController.end();
  expect(Location.stopLocationUpdatesAsync).toHaveBeenCalled();
  await expect(Location.hasStartedLocationUpdatesAsync(WALK_TASK)).resolves.toBe(false);
});

it('il sistema chiederà il permesso solo se manca e non è bloccato', async () => {
  const read = jest.mocked(Location.getForegroundPermissionsAsync);
  const answer = (granted: boolean, canAskAgain: boolean) => read.mockResolvedValueOnce({ granted, canAskAgain } as Location.LocationPermissionResponse);
  answer(false, true);
  await expect(location.willAsk()).resolves.toBe(true);
  answer(false, false);
  await expect(location.willAsk()).resolves.toBe(false);
  answer(true, true);
  await expect(location.willAsk()).resolves.toBe(false);
});

it('sul disco restano solo sì e no', async () => {
  const value = { voice: true, stories: false, notificationsAsked: true, notificationsTold: false, noticeAccepted: true };
  await preferences.save(value);
  await expect(preferences.load()).resolves.toEqual(value);
  expect(await AsyncStorage.getAllKeys()).toEqual(['walk.preferences']);
});

it('le notifiche chiedono il permesso, hanno un canale e l’identificatore che sostituisce', async () => {
  const Notifications = jest.requireMock('expo-notifications');
  jest.mocked(Notifications.requestPermissionsAsync).mockClear();
  await expect(notifications.prepare('Guida a piedi', false)).resolves.toBe(false);
  expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
  await expect(notifications.prepare('Guida a piedi', true)).resolves.toBe(true);
  await notifications.show('walk-turn', 'titolo', 'testo');
  expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(expect.objectContaining({ identifier: 'walk-turn' }));
});
