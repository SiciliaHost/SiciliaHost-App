// L'avvio della guida, uguale dai tre punti (mappa, fermata, percorso a tappe): il permesso di
// posizione si chiede solo dopo il tocco e, la prima volta, dopo un avviso che spiega come la guida
// la usa. L'avviso c'è anche a permesso già dato: solo il suo pulsante fa partire la guida.
// Se non si può partire lo dice qui, senza cambiare schermata.
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, Platform, StyleSheet, View } from 'react-native';

import { TransitButton } from '@/features/transit';
import { useLanguage } from '@/i18n';
import { spacing } from '@/theme';
import { AppText, Button, type ButtonVariant } from '@/ui';

import { walkController } from '../runtime/instance';
import type { StartFailure, WalkRequest } from '../runtime/types';
import { useWalkT } from './useWalkT';

export interface StartWalkButtonProps {
  kind: WalkRequest['kind'];
  stops: WalkRequest['stops'];
  destination?: WalkRequest['destination'];
  label: string;
  variant?: ButtonVariant;
  /** Se è troppo lontano a piedi, offre «Bus e tram» (dove la schermata non ce l'ha già). */
  offerTransit?: boolean;
  testID?: string;
}

export function StartWalkButton({ kind, stops, destination, label, variant = 'secondary', offerTransit = false, testID = 'walk-start' }: StartWalkButtonProps) {
  const t = useWalkT();
  const router = useRouter();
  const { language } = useLanguage();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<StartFailure | null>(null);

  // La richiesta è quella del tocco: se la scheda cambia sotto la finestra, la meta resta la stessa.
  const start = async (request: WalkRequest = { kind, stops, destination, language }, noticeAccepted = false) => {
    setBusy(true);
    setFailure(null);
    const result = await walkController.start(request, { noticeAccepted });
    setBusy(false);
    if (result.ok) router.push('/cammina');
    else if (result.reason === 'notice') showNotice(result.asksPermission, () => void start(request, true));
    else if (result.reason !== 'cancelled') setFailure(result.reason);
  };

  const showNotice = (asksPermission: boolean, accept: () => void) => {
    // Apple: la finestra che precede la richiesta del sistema ha un solo pulsante, e porta lì.
    const buttons =
      Platform.OS === 'ios' && asksPermission
        ? [{ text: t('start.notice.continue'), onPress: accept }]
        : [
            { text: t('start.notice.no'), style: 'cancel' as const },
            { text: t('start.notice.yes'), onPress: accept },
          ];
    // «Indietro» e un tocco fuori chiudono e basta: non sono un sì.
    Alert.alert(t('start.notice.title'), t('start.notice.body'), buttons, { cancelable: true });
  };

  // Una sola guida alla volta: quella in corso non si butta via per un tocco.
  const press = () => {
    if (walkController.getSnapshot().status !== 'walking') return void start();
    Alert.alert(t('start.replace.title'), t('start.replace.body'), [
      { text: t('start.replace.no'), style: 'cancel' },
      { text: t('start.replace.yes'), onPress: () => void start() },
    ]);
  };

  return (
    <View style={styles.group}>
      <Button variant={variant} label={label} loading={busy} onPress={press} testID={testID} />
      <AppText variant="small" color="ombra70">
        {t('start.hint')}
      </AppText>
      {failure ? (
        <AppText variant="small" color="soleScuro" accessibilityLiveRegion="polite" testID={`${testID}-error`}>
          {t(`start.fail.${failure}`)}
        </AppText>
      ) : null}
      {failure === 'too-far' && offerTransit && stops[0] ? (
        <TransitButton destination={{ name: stops[0].name, lat: stops[0].lat, lng: stops[0].lng }} testID={`${testID}-transit`} />
      ) : null}
      {failure === 'blocked' || failure === 'services-off' ? (
        <Button variant="link" label={t('start.settings')} onPress={() => void Linking.openSettings().catch(() => undefined)} testID={`${testID}-settings`} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ group: { gap: spacing.sm } });
