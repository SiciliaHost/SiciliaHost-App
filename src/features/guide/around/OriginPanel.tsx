// Da dove si misura, e come cambiarlo. La posizione si chiede solo al tocco di un pulsante che ha
// accanto la spiegazione; negata o senza segnale si parte dai Quattro Canti. Mentre si cerca non si
// offre il centro: la risposta del GPS arriverebbe dopo e scavalcherebbe la scelta.
import { useEffect } from 'react';
import { AppState, StyleSheet, View } from 'react-native';

import { CENTER_POINT, type useOrigin } from '@/features/transit/useOrigin';
import type { Origin } from '@/features/transit/types';
import { colors, spacing } from '@/theme';
import { AppText, Button, Icon } from '@/ui';

import { useGuideT } from '../useT';

export interface OriginPanelProps {
  origin: ReturnType<typeof useOrigin>;
  /** Il punto da cui è misurato l'elenco a schermo; `null` prima del primo. */
  from: Origin | null;
}

export function OriginPanel({ origin, from }: OriginPanelProps) {
  const t = useGuideT('around.origin');
  const { state, allow, retry, choose, openSettings } = origin;
  const needsSettings = (state.status === 'denied' && state.blocked) || (state.status === 'failed' && state.reason === 'services-off');
  const searching = state.status === 'checking' || state.status === 'locating';

  // Di ritorno dalle Impostazioni si rilegge il permesso da soli.
  useEffect(() => {
    if (!needsSettings) return;
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') void retry();
    });
    return () => subscription.remove();
  }, [needsSettings, retry]);

  const message = searching
    ? t('locating')
    : state.status === 'explain'
      ? t('explain')
      : state.status === 'denied'
        ? t(state.blocked ? 'blocked' : 'denied')
        : state.status === 'failed'
          ? t(`failed.${state.reason}`)
          : null;
  // Senza ancora un elenco è l'unico invito della schermata; dopo, un pulsante quieto.
  const variant = from ? 'secondary' : 'primary';

  return (
    <View style={styles.box} testID="around-origin">
      {from ? (
        <AppText variant="bodyStrong" testID="around-from">
          {t(from.kind === 'gps' ? 'fromMe' : 'fromCenter')}
        </AppText>
      ) : null}
      {message ? (
        <AppText color="ombra70" accessibilityLiveRegion="polite">
          {message}
        </AppText>
      ) : null}
      {state.status === 'ready' ? (
        from?.kind === 'gps' ? (
          <Button variant="link" label={t('refresh')} onPress={() => void retry()} style={styles.start} testID="around-refresh" />
        ) : (
          <>
            <AppText variant="small" color="ombra70">
              {t('explain')}
            </AppText>
            <Button variant="secondary" label={t('useMine')} icon={<Icon name="pin" size={20} />} onPress={() => void allow()} testID="around-locate" />
          </>
        )
      ) : null}
      {state.status === 'ready' || searching ? null : (
        <>
          {needsSettings ? (
            <Button variant={variant} label={t('settings')} onPress={openSettings} testID="around-settings" />
          ) : (
            <Button
              variant={variant}
              label={state.status === 'failed' ? t('retry') : t('useMine')}
              icon={<Icon name="pin" size={20} color={from ? colors.ombra : colors.calcePuro} />}
              onPress={() => void (state.status === 'failed' ? retry() : allow())}
              testID="around-locate"
            />
          )}
          {from?.kind === 'center' ? null : <Button variant="secondary" label={t('center')} onPress={() => choose('center', CENTER_POINT)} testID="around-center" />}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ box: { gap: spacing.sm }, start: { alignSelf: 'flex-start' } });
