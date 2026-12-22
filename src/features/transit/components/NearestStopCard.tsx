// La fermata più vicina, in cima alle partenze: dov'è rispetto a chi guarda, quanto si cammina e quali
// linee ci passano. L'anteprima è ferma (dentro un elenco che scorre un dito ci resterebbe intrappolato):
// il tocco apre la stessa mappa a tutto schermo, che si sposta e si ingrandisce.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/theme';
import { AppText, Card, MapView } from '@/ui';

import { roundMeters, type NearestStop } from '../logic';
import { buildStopMap, lineName, walkText } from '../present';
import type { Origin } from '../types';
import { useTransitT } from '../useT';
import { LineBadges, StopSheet } from './MapSheets';

export interface NearestStopCardProps {
  nearest: NearestStop;
  origin: Origin;
  originLabel: string;
  attribution: string;
}

export function NearestStopCard({ nearest, origin, originLabel, attribution }: NearestStopCardProps) {
  const t = useTransitT();
  // Si apre la fermata toccata: se intanto le sue corse passano, la mappa aperta non cambia sotto gli occhi.
  const [opened, setOpened] = useState<NearestStop | null>(null);
  const { stop } = nearest.option;
  const label = t('nearest.cardLabel', {
    name: stop.name,
    walk: t('list.walkLong', { minutes: nearest.walkMinutes, meters: roundMeters(stop.walkMeters) }),
    lines: nearest.lines.map((option) => lineName(option, t)).join(', '),
  });

  return (
    <View style={styles.group}>
      <AppText variant="headline" accessibilityRole="header">
        {t('nearest.title')}
      </AppText>
      <Card onPress={() => setOpened(nearest)} accessibilityLabel={label} accessibilityHint={t('nearest.hint')} style={styles.card} testID="transit-nearest">
        <View pointerEvents="none" importantForAccessibility="no-hide-descendants" style={styles.clip}>
          <MapView mode="stop" stop={buildStopMap(nearest, origin, originLabel, false)} style={styles.map} />
        </View>
        <View style={styles.body}>
          <View style={styles.row}>
            <View style={styles.text}>
              <AppText variant="cardTitle">{stop.name}</AppText>
              <AppText color="ombra70">{walkText(stop.walkMeters, nearest.walkMinutes, t)}</AppText>
            </View>
            <AppText variant="bodyStrong" style={styles.open}>
              {t('nearest.open')}
            </AppText>
          </View>
          <LineBadges lines={nearest.lines} />
        </View>
      </Card>
      {opened ? <StopSheet nearest={opened} map={buildStopMap(opened, origin, originLabel, true)} attribution={attribution} onClose={() => setOpened(null)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.md },
  card: { padding: 0, gap: 0 },
  // Il taglio sta sulla mappa e non sulla scheda: su iOS `overflow` toglierebbe l'ombra.
  clip: { borderTopLeftRadius: radius.soft - 1, borderTopRightRadius: radius.soft - 1, overflow: 'hidden' },
  map: { height: 240, aspectRatio: undefined, borderRadius: 0 },
  body: { padding: spacing.lg, gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  text: { flex: 1, gap: 2 },
  open: { textDecorationLine: 'underline', textDecorationColor: colors.sole },
});
