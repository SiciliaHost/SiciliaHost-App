// Il percorso a piedi tra i mercati: tappe in ordine, distanza in linea d'aria, piatti da cercare.
// Ogni tappa è un pulsante che apre il mercato sulla mappa dell'app.
import { StyleSheet, View } from 'react-native';

import { useLanguage } from '@/i18n';
import { colors, radius, spacing, touch } from '@/theme';
import { AppText, Card, Icon, PressableScale } from '@/ui';

import { formatDistance } from '../../geo';
import { useGuideActions } from '../../useGuideActions';
import { useGuideT } from '../../useT';
import { StatusRow } from '../musei/status';

import { describeMarketStatus } from './MarketCard';
import { planWalk } from './logic';

export function WalkSection({ now }: { now: Date }) {
  const c = useGuideT('common');
  const a = useGuideT('worlds.cibo');
  const { language } = useLanguage();
  const { openMap } = useGuideActions();
  const { legs, totalKm } = planWalk(now);

  return (
    <View style={styles.wrap} testID="food-walk">
      <AppText variant="small" color="ombra70">
        {a('walk.description', { distance: formatDistance(totalKm, language) })}
      </AppText>
      <Card style={styles.card}>
        {legs.map((leg, index) => {
          const status = describeMarketStatus(leg.status, c, a);
          return (
            <View key={leg.market.id}>
              {leg.kmFromPrevious !== null ? (
                <View style={styles.leg}>
                  <Icon name="forward" size={16} color={colors.ombra70} />
                  <AppText variant="caption" color="ombra70" style={styles.grow}>
                    {a('walk.legDistance', { distance: formatDistance(leg.kmFromPrevious, language) })}
                  </AppText>
                </View>
              ) : null}
              <PressableScale
                haptic={false}
                scaleTo={0.99}
                testID={`food-walk-stop:${leg.market.id}`}
                accessibilityRole="button"
                accessibilityLabel={`${index + 1}. ${leg.market.name}. ${status.text}`}
                accessibilityHint={c('map')}
                onPress={() => openMap({ name: leg.market.name, coordinates: leg.market.coordinates })}
                style={styles.stop}
              >
                <View style={styles.number}>
                  <AppText variant="small" color="calcePuro" align="center">
                    {index + 1}
                  </AppText>
                </View>
                <View style={styles.grow}>
                  <AppText variant="cardTitle">{leg.market.name}</AppText>
                  <StatusRow text={status.text} tone={status.tone} />
                  <AppText variant="small" color="ombra70">
                    {a('walk.lookFor', { dishes: leg.dishes.map((dish) => dish.name).join(', ') })}
                  </AppText>
                </View>
              </PressableScale>
            </View>
          );
        })}
      </Card>
      <AppText variant="small" color="ombra70">
        {a('walk.end')}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  card: { gap: spacing.xs },
  grow: { flex: 1, gap: spacing.xs },
  stop: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start', minHeight: touch.min, paddingVertical: spacing.xs },
  number: { width: 28, height: 28, borderRadius: radius.pill, backgroundColor: colors.ombra, justifyContent: 'center' },
  leg: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xs, paddingLeft: spacing.xs },
});
