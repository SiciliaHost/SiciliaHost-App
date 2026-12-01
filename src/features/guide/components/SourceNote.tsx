// «Fonte: … · verificato il 1 dicembre 2026». La data è quella dell'ultimo controllo del dato.
import { StyleSheet } from 'react-native';
import { useFormatter } from 'use-intl';

import { AppText } from '@/ui';

import { useGuideT } from '../useT';
import { isoDay } from '../model';

/** `https://www.gesap.it/orari` -> `gesap.it`. */
export function sourceHost(source: string): string {
  const match = /^https?:\/\/(?:www\.)?([^/?#]+)/i.exec(source);
  return match ? match[1] : source;
}

export function SourceNote({ source, verifiedAt, testID }: { source: string; verifiedAt: string; testID?: string }) {
  const t = useGuideT('common');
  const format = useFormatter();
  const date = isoDay.test(verifiedAt)
    ? format.dateTime(new Date(`${verifiedAt}T12:00:00Z`), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Rome' })
    : verifiedAt;
  return (
    <AppText variant="caption" color="ombra45" style={styles.text} testID={testID}>
      {`${t('source')}: ${sourceHost(source)} · ${t('verifiedOn', { date })}`}
    </AppText>
  );
}

const styles = StyleSheet.create({ text: { fontFamily: 'Karla_400Regular' } });
