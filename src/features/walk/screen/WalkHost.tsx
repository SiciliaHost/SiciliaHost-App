// Montato una volta nel layout principale: tiene la passeggiata raggiungibile da ogni schermata.
// - Il tocco su una notifica della guida apre /cammina.
// - Arrivati a una fermata si aprono le partenze (subito se l'app è aperta, altrimenti al rientro).
// - Fuori da /cammina, mentre si cammina, una pastiglia con il Cactus riporta alla guida. Sta in basso
//   a destra, sopra la barra a schede e i campi in fondo: non sposta nessun contenuto e sparisce da sé.
import * as Notifications from 'expo-notifications';
import { usePathname, useRootNavigationState, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatDistance } from '@/features/guide/geo';
import { useLanguage } from '@/i18n';
import { colors, radius, shadow, spacing } from '@/theme';
import { AppText, PressableScale, useKeyboardVisible } from '@/ui';
import { TAB_BAR_HEIGHT, tabBarInset } from '@/ui/tabbar/TabBarInset';

import { Cactus } from '../cactus';
import { walkController } from '../runtime/instance';
import { useWalk } from '../runtime/useWalk';
import { departuresHref } from './departures';
import { useWalkT } from './useWalkT';

const WALK_PATH = '/cammina';

export function WalkHost() {
  const router = useRouter();
  const pathname = usePathname();
  const ready = !!useRootNavigationState()?.key;
  const { language } = useLanguage();
  const walk = useWalk();
  const [taps, setTaps] = useState(0);
  const handledTaps = useRef(0);
  const [active, setActive] = useState(() => AppState.currentState !== 'background');
  const { status, departuresFor } = walk;

  useEffect(() => {
    // All'avvio: aggiornamenti rimasti da un'app chiusa dal sistema.
    void walkController.stopOrphan();
    const subscription = AppState.addEventListener('change', (next) => {
      setActive(next === 'active');
      if (next === 'active') void walkController.foreground();
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => walkController.setLanguage(language), [language, status]);

  // Il tocco su una notifica della guida: quello che ha aperto l'app e quelli che arrivano dopo.
  useEffect(() => {
    const read = (response?: Notifications.NotificationResponse | null) => {
      if (!response?.notification?.request?.content.data?.walk) return;
      Notifications.clearLastNotificationResponse();
      setTaps((count) => count + 1);
    };
    try {
      read(Notifications.getLastNotificationResponse());
    } catch {
      // Una risposta illeggibile non deve fermare l'app: resta il tocco sulle notifiche successive.
    }
    const subscription = Notifications.addNotificationResponseReceivedListener(read);
    return () => subscription?.remove?.();
  }, []);

  useEffect(() => {
    if (!ready || taps === handledTaps.current) return;
    handledTaps.current = taps;
    // Alla fermata ci pensa l'effetto qui sotto, che apre le partenze.
    // Vale in tutti e due gli ordini: partenze ancora da aprire, o già aperte.
    const { departuresFor: waiting, departuresOpened } = walkController.getSnapshot();
    if (!waiting && !departuresOpened && pathname !== WALK_PATH) router.push(WALK_PATH);
  }, [ready, taps, pathname, router]);

  useEffect(() => {
    if (!ready || !active || !departuresFor) return;
    walkController.consumeDepartures();
    if (pathname === WALK_PATH) router.replace(departuresHref(departuresFor));
    else router.push(departuresHref(departuresFor));
  }, [ready, active, departuresFor, pathname, router]);

  if (status !== 'walking' || pathname === WALK_PATH) return null;
  return <Pill />;
}

function Pill() {
  const t = useWalkT();
  const router = useRouter();
  const { language } = useLanguage();
  const { walk } = useWalk();
  const bottom = useSafeAreaInsets().bottom;
  if (useKeyboardVisible() || !walk) return null;
  const distance = formatDistance(walk.remainingM / 1000, language);
  return (
    <PressableScale
      testID="walk-pill"
      accessibilityRole="button"
      accessibilityLabel={`${t('pill.label')}, ${distance}`}
      onPress={() => router.push(WALK_PATH)}
      style={[styles.pill, { bottom: tabBarInset(TAB_BAR_HEIGHT, bottom) + spacing.sm }]}
    >
      <Cactus pose="guide" size={40} />
      <AppText variant="button" color="calce">
        {t('pill.label')}
      </AppText>
      <AppText variant="small" color="calce">
        {distance}
      </AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  pill: { position: 'absolute', right: spacing.md, maxWidth: '85%', flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 48, paddingLeft: spacing.sm, paddingRight: spacing.lg, borderRadius: radius.pill, backgroundColor: colors.ombra, ...shadow.lift },
});
