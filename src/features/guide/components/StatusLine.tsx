// «Aperto ora · fino alle 19:00» / «Chiuso · riapre domani alle 09:00», in ora di Roma.
import { StyleSheet, View } from 'react-native';

import { colors, spacing } from '@/theme';
import { AppText, Icon } from '@/ui';

import { openStatus, type NextOpening } from '../hours';
import type { WeeklyHours } from '../model';
import { useGuideT, type GuideTranslate } from '../useT';

export function closedLabel(next: NextOpening | null, t: GuideTranslate): string {
  if (!next) return t('closedNow');
  if (next.daysAhead === 0) return t('reopensToday', { time: next.time });
  if (next.daysAhead === 1) return t('reopensTomorrow', { time: next.time });
  return t('reopensOn', { day: t(`weekday.${next.weekday}`), time: next.time });
}

export function statusLabel(hours: WeeklyHours, now: Date, t: GuideTranslate): { open: boolean; text: string } {
  const status = openStatus(hours, now);
  if (status.state === 'open') return { open: true, text: status.until ? t('openUntil', { time: status.until }) : t('openAlways') };
  return { open: false, text: closedLabel(status.next, t) };
}

export interface StatusLineProps {
  hours: WeeklyHours;
  now?: Date;
  testID?: string;
}

export function StatusLine({ hours, now = new Date(), testID }: StatusLineProps) {
  const t = useGuideT('common');
  const { open, text } = statusLabel(hours, now, t);
  return (
    <View style={styles.row} testID={testID} accessible accessibilityLabel={text}>
      <Icon name="clock" size={18} color={open ? colors.verde : colors.ombra70} />
      <AppText variant="small" color={open ? 'verde' : 'ombra70'} style={styles.text}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  text: { flexShrink: 1 },
});
