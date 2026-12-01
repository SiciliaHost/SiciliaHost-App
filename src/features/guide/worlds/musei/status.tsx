// Lo stato di un luogo di cultura a parole: «Aperto fino alle 18:00 · ultimo ingresso 17:20».
import { StyleSheet, View } from 'react-native';

import { colors, spacing } from '@/theme';
import { AppText, Icon } from '@/ui';

import { closedLabel } from '../../components/StatusLine';
import type { GuideTranslate } from '../../useT';

import type { PlaceStatus } from './schedule';

export type StatusTone = 'open' | 'warn' | 'closed';

/** `c` = testi comuni della Guida (`common`), `a` = testi del mondo musei. */
export function describeStatus(status: PlaceStatus, c: GuideTranslate, a: GuideTranslate): { text: string; tone: StatusTone } {
  switch (status.state) {
    case 'always':
      return { text: a('status.always'), tone: 'open' };
    case 'open':
      if (status.untilIsLastEntry) return { text: a('status.lastEntryUntil', { time: status.until }), tone: 'open' };
      if (status.lastEntry) return { text: a('status.openUntilLast', { until: status.until, last: status.lastEntry }), tone: 'open' };
      return { text: c('openUntil', { time: status.until }), tone: 'open' };
    case 'last-entry-passed':
      return { text: a('status.lastEntryPassed', { time: status.closesAt }), tone: 'warn' };
    case 'verify':
      return { text: status.reason === 'holiday' ? a('status.verifyHoliday') : a('status.verifySeason'), tone: 'warn' };
    case 'closed': {
      const next = status.next;
      if (!next) return { text: c('closedNow'), tone: 'closed' };
      if (next.time === null) return { text: a('status.closedVerifyNext', { day: c(`weekday.${next.weekday}`) }), tone: 'warn' };
      return { text: closedLabel({ daysAhead: next.daysAhead, weekday: next.weekday, time: next.time }, c), tone: 'closed' };
    }
  }
}

const TONE_COLOR = { open: colors.verde, warn: colors.soleScuro, closed: colors.ombra70 } as const;

export function StatusRow({ text, tone, testID }: { text: string; tone: StatusTone; testID?: string }) {
  const color = tone === 'open' ? 'verde' : tone === 'warn' ? 'soleScuro' : 'ombra70';
  return (
    <View style={styles.row} testID={testID} accessible accessibilityLabel={text}>
      <Icon name="clock" size={18} color={TONE_COLOR[tone]} />
      <AppText variant="small" color={color} style={styles.text}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  text: { flexShrink: 1 },
});
