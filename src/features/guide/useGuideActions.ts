// Le tre azioni di una scheda luogo. La telefonata chiede sempre conferma: un tocco sbagliato non
// deve chiamare il 118.
import { useCallback } from 'react';
import { Alert } from 'react-native';

import { openInMaps, openTransit as openTransitUrl, openUrl, safeWebUrl, telUrl, type MapTarget } from './links';
import { useGuideT } from './useT';

export function useGuideActions() {
  const t = useGuideT('common');

  const report = useCallback(
    (opened: boolean) => {
      if (!opened) Alert.alert(t('openFailed'));
    },
    [t]
  );

  const openMap = useCallback((target: MapTarget) => void openInMaps(target).then(report), [report]);

  /** Indicazioni con i mezzi pubblici verso il luogo, dall'app di mappe. */
  const openTransit = useCallback((target: MapTarget) => void openTransitUrl(target).then(report), [report]);

  const openLink = useCallback(
    (url: string) => {
      const safe = safeWebUrl(url);
      if (safe) void openUrl(safe).then(report);
      else report(false);
    },
    [report]
  );

  /** Mostra «Chiamare {name}?» e solo dopo la conferma apre il telefono. */
  const call = useCallback(
    (number: string, name: string) => {
      const url = telUrl(number);
      if (!url) return report(false);
      Alert.alert(t('callTitle', { name }), t('callBody', { number }), [
        { text: t('cancel'), style: 'cancel' },
        { text: t('callAction'), onPress: () => void openUrl(url).then(report) },
      ]);
    },
    [report, t]
  );

  return { openMap, openTransit, openLink, call };
}
