// Le tre azioni di una scheda luogo. La telefonata chiede sempre conferma: un tocco sbagliato non
// deve chiamare il 118.
import { useRouter } from 'expo-router';
import { useCallback } from 'react';
import { Alert } from 'react-native';

import { placeMapHref } from '@/features/map';

import { openInMaps, openUrl, safeWebUrl, telUrl, type MapTarget } from './links';
import { useGuideT } from './useT';

export function useGuideActions() {
  const t = useGuideT('common');
  const router = useRouter();

  const report = useCallback(
    (opened: boolean) => {
      if (!opened) Alert.alert(t('openFailed'));
    },
    [t]
  );

  /** La mappa dell'app (/mappa). Solo senza coordinate verificate si ripiega sull'app di mappe del telefono. */
  const openMap = useCallback(
    ({ coordinates, name, address }: MapTarget) => {
      if (coordinates) router.push(placeMapHref({ ...coordinates, name: name ?? address ?? '', address }));
      else void openInMaps({ name, address }).then(report);
    },
    [report, router]
  );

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

  return { openMap, openLink, call };
}
