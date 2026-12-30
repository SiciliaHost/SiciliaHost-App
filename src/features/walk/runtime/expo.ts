// Lo strato fra il controllore e i moduli nativi. Solo questo file (con `task.ts`) li importa.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import * as Speech from 'expo-speech';
import { AppState, Platform } from 'react-native';

import type { AppLanguage } from '@/i18n/languages';
import { colors } from '@/theme';

import type { Fix } from '../engine';
import type { LocationPort, NotificationsPort, PreferencesPort, SpeechPort } from './types';

export const WALK_TASK = 'sh.walk.location';
export const WALK_CHANNEL = 'walk-guide';
export const PREFERENCES_KEY = 'walk.preferences';

const FIX_TIMEOUT_MS = 12_000;
const LAST_KNOWN_MAX_AGE_MS = 60_000;

export const toFix = ({ coords, timestamp }: Location.LocationObject): Fix => ({
  lat: coords.latitude,
  lng: coords.longitude,
  accuracyM: coords.accuracy ?? Infinity,
  at: timestamp,
});

export const location: LocationPort = {
  async requestPermission() {
    // Solo «mentre usi l'app»: il permesso «sempre» non si chiede mai.
    const response = await Location.requestForegroundPermissionsAsync();
    if (response.granted) return 'granted';
    return response.canAskAgain ? 'denied' : 'blocked';
  },
  async hasPermission() {
    return (await Location.getForegroundPermissionsAsync()).granted;
  },
  async willAsk() {
    const { granted, canAskAgain } = await Location.getForegroundPermissionsAsync();
    return !granted && canAskAgain;
  },
  servicesEnabled: () => Location.hasServicesEnabledAsync(),
  async current() {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => reject(new Error('timeout')), FIX_TIMEOUT_MS);
    });
    try {
      // Niente finestra di Google sulla «precisione della posizione»: a chi la rifiuta expo-location nega anche il GPS.
      return toFix(await Promise.race([Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High, mayShowUserSettingsDialog: false }), timeout]));
    } catch (error) {
      const last = await Location.getLastKnownPositionAsync({ maxAge: LAST_KNOWN_MAX_AGE_MS });
      if (last) return toFix(last);
      throw error;
    } finally {
      clearTimeout(timer);
    }
  },
  start: ({ title, body }) =>
    Location.startLocationUpdatesAsync(WALK_TASK, {
      accuracy: Location.Accuracy.High,
      // Espliciti: con `High` il predefinito di Android è 50 m, troppo per annunciare le svolte.
      distanceInterval: 0,
      timeInterval: 2000,
      activityType: Location.ActivityType.Fitness,
      showsBackgroundLocationIndicator: true,
      pausesUpdatesAutomatically: false,
      foregroundService: {
        notificationTitle: title,
        notificationBody: body,
        notificationColor: colors.verde,
        killServiceOnDestroy: true,
      },
    }),
  async stop() {
    if (await Location.hasStartedLocationUpdatesAsync(WALK_TASK)) await Location.stopLocationUpdatesAsync(WALK_TASK);
  },
};

export const notifications: NotificationsPort = {
  async prepare(channelName, ask) {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(WALK_CHANNEL, { name: channelName, importance: AndroidImportance.HIGH });
    }
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    if (!ask || !current.canAskAgain) return false;
    return (await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true } })).granted;
  },
  async show(id, title, body) {
    await Notifications.scheduleNotificationAsync({
      identifier: id,
      content: { title, body, data: { walk: true } },
      // Subito; su Android nel canale della guida. L'immagine del Cactus la mette la configurazione.
      trigger: Platform.OS === 'android' ? { channelId: WALK_CHANNEL } : null,
    });
  },
  async dismiss(ids) {
    await Promise.all(ids.map((id) => Notifications.dismissNotificationAsync(id)));
  },
};

const VOICES: Record<AppLanguage, string> = { it: 'it-IT', en: 'en-GB', fr: 'fr-FR', pl: 'pl-PL' };

export const speech: SpeechPort = {
  say(text, language) {
    void Speech.stop()
      .catch(() => undefined)
      .then(() => Speech.speak(text, { language: VOICES[language] }));
  },
  stop() {
    void Speech.stop().catch(() => undefined);
  },
};

/** Solo sì e no (interruttori, permesso notifiche, avviso sulla posizione): nessun dato di posizione tocca il disco. */
export const preferences: PreferencesPort = {
  async load() {
    const data = JSON.parse((await AsyncStorage.getItem(PREFERENCES_KEY)) ?? '{}') as Record<string, unknown>;
    const flag = (value: unknown) => (typeof value === 'boolean' ? value : undefined);
    return {
      voice: flag(data.voice),
      stories: flag(data.stories),
      notificationsAsked: flag(data.notificationsAsked),
      notificationsTold: flag(data.notificationsTold),
      noticeAccepted: flag(data.noticeAccepted),
    };
  },
  save: (value) => AsyncStorage.setItem(PREFERENCES_KEY, JSON.stringify(value)),
};

export const isForeground = () => AppState.currentState === 'active';

/** Si risolve quando l'app è attiva; dopo 10 secondi si arrende e lascia che l'avvio fallisca. */
export function whenForeground(): Promise<void> {
  if (isForeground()) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer);
      subscription.remove();
      resolve();
    };
    const timer = setTimeout(done, 10_000);
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') done();
    });
  });
}
