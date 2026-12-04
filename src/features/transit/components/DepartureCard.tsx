// Una linea da una fermata vicina: il suo numero, dove si sale, quanto si cammina e i prossimi
// due orari, grandi e toccabili (aprono la mappa sulla fermata).
import { StyleSheet, View } from 'react-native';

import { colors, radius, spacing, touch } from '@/theme';
import { AppText, Card, Icon, PressableScale } from '@/ui';

import { roundMeters, type ShownOption } from '../logic';
import { delayText, departureLabel, headsignText, lineName, relativeText, walkText } from '../present';
import type { Departure, DepartureOption } from '../types';
import { useTransitT } from '../useT';
import { RouteBadge } from './RouteBadge';

export interface DepartureCardProps {
  item: ShownOption;
  onOpen: (option: DepartureOption, departure: Departure) => void;
}

export function DepartureCard({ item, onOpen }: DepartureCardProps) {
  const t = useTransitT();
  const { option } = item;
  const heading = `${lineName(option, t)} ${headsignText(option, t)}`.trim();
  const walk = walkText(option.stop.walkMeters, item.walkMinutes, t);

  return (
    <Card testID={`transit-option:${option.stop.id}:${option.route.id}`} style={styles.card}>
      <View style={styles.head}>
        <RouteBadge label={option.route.shortName} color={option.route.color} train={option.route.type === 'train'} />
        <View style={styles.headText}>
          <AppText variant="cardTitle" accessibilityRole="header">
            {heading}
          </AppText>
          <View style={styles.stopLine}>
            <Icon name="pin" size={16} />
            <AppText variant="small" color="ombra70" style={styles.stopText}>
              {`${t('list.stopName', { name: option.stop.name })} · ${walk}`}
            </AppText>
          </View>
        </View>
      </View>
      <View style={styles.times}>
        {item.departures.map(({ departure, relative, reachable, delay }) => (
          <PressableScale
            key={departure.tripId + departure.epochMs}
            testID={`departure:${departure.tripId}`}
            accessibilityRole="button"
            accessibilityLabel={departureLabel(option, departure, relative, t, delay)}
            accessibilityHint={reachable ? undefined : t('list.tooEarly')}
            onPress={() => onOpen(option, departure)}
            style={[styles.time, !reachable && styles.timeLate]}
            scaleTo={0.97}
          >
            <AppText variant="price" style={styles.clock}>
              {departure.time}
            </AppText>
            <AppText variant="small" color={reachable ? 'ombra70' : 'soleScuro'}>
              {relative ? relativeText(relative, t) : ' '}
            </AppText>
            {departure.estimated ? (
              <AppText variant="caption" color="ombra70" testID={`departure-estimated:${departure.tripId}`}>
                {t('list.estimated')}
              </AppText>
            ) : null}
            {delay ? (
              <AppText variant="caption" color={delay.kind === 'late' ? 'coralloFondo' : 'verde'}>
                {delayText(delay, t)}
              </AppText>
            ) : null}
          </PressableScale>
        ))}
      </View>
      {item.departures.some((entry) => !entry.reachable) ? (
        <AppText variant="small" color="soleScuro">
          {`${t('list.tooEarly')} (${roundMeters(option.stop.walkMeters)} m)`}
        </AppText>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  head: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  headText: { flex: 1, gap: 2 },
  stopLine: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs },
  stopText: { flex: 1 },
  times: { flexDirection: 'row', gap: spacing.md },
  time: {
    flex: 1,
    minHeight: touch.button + spacing.lg,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.soft,
    backgroundColor: colors.calce,
    borderWidth: 1,
    borderColor: colors.ombra25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeLate: { backgroundColor: colors.calcePuro, borderStyle: 'dashed' },
  clock: { fontSize: 26, lineHeight: 32 },
});
