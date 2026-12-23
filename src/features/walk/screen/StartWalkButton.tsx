// L'avvio della guida, uguale dai tre punti (mappa, fermata, percorso a tappe): il permesso di
// posizione si chiede solo dopo il tocco. Se non si può partire lo dice qui, senza cambiare schermata.
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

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

  const start = async () => {
    setBusy(true);
    setFailure(null);
    const result = await walkController.start({ kind, stops, destination, language });
    setBusy(false);
    if (result.ok) router.push('/cammina');
    else if (result.reason !== 'cancelled') setFailure(result.reason);
  };

  return (
    <View style={styles.group}>
      <Button variant={variant} label={label} loading={busy} onPress={() => void start()} testID={testID} />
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
