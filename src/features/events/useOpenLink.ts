// Aprire un link, una telefonata o le mappe: se il telefono non può, lo si dice.
import { useCallback } from 'react';
import { Alert } from 'react-native';

import { openMaps, openUrl, type Place } from './links';
import { useT } from './useT';

export function useOpenLink() {
  const t = useT('app.events.common');
  const report = useCallback((opened: boolean) => {
    if (!opened) Alert.alert(t('openFailed'));
  }, [t]);
  return {
    open: useCallback((url: string) => void openUrl(url).then(report), [report]),
    openInMaps: useCallback((place: Place) => void openMaps(place).then(report), [report]),
  };
}
