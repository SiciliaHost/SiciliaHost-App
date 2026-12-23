// «Mezza giornata a piedi»: due giri in ordine di visita, con lo stato di ogni tappa adesso.
// Ogni tappa è un pulsante che apre la scheda del luogo; sotto, «Mappa».
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useLanguage } from '@/i18n';
import { colors, radius, spacing, touch } from '@/theme';
import { AppText, Button, Card, Icon, PressableScale } from '@/ui';

import { placeHref } from '../../catalog/data';
import { formatDistance } from '../../geo';
import { useGuideActions } from '../../useGuideActions';
import { useGuideT } from '../../useT';

import { ITINERARIES } from './data';
import { FilterChips } from './FilterChips';
import { planItinerary } from './logic';
import { describeStatus, StatusRow } from './status';

export function ItinerarySection({ now }: { now: Date }) {
  const c = useGuideT('common');
  const a = useGuideT('worlds.musei');
  const { language } = useLanguage();
  const { openMap } = useGuideActions();
  const router = useRouter();
  const k = useGuideT('catalog');
  const [selected, setSelected] = useState(ITINERARIES[0].id);
  const itinerary = ITINERARIES.find((entry) => entry.id === selected) ?? ITINERARIES[0];
  const plan = planItinerary(itinerary, now);

  return (
    <View style={styles.wrap} testID="museums-itinerary">
      <FilterChips
        testID="museums-itinerary-chips"
        accessibilityLabel={a('itinerary.title')}
        value={selected}
        onChange={setSelected}
        options={ITINERARIES.map((entry) => ({ id: entry.id, label: a(`itinerary.${entry.id}.title`) }))}
      />
      <AppText variant="small" color="ombra70">
        {a(`itinerary.${itinerary.id}.description`)}
      </AppText>
      <Card style={styles.card}>
        {plan.stops.map((stop, index) => {
          const status = describeStatus(stop.status, c, a);
          return (
            <View key={stop.place.id}>
              {stop.kmFromPrevious !== null ? (
                <View style={styles.leg}>
                  <Icon name="forward" size={16} color={colors.ombra70} />
                  <AppText variant="caption" color="ombra70" style={styles.grow}>
                    {a('itinerary.legDistance', { distance: formatDistance(stop.kmFromPrevious, language) })}
                  </AppText>
                </View>
              ) : null}
              <PressableScale
                haptic={false}
                scaleTo={0.99}
                testID={`museums-itinerary-stop:${stop.place.id}`}
                accessibilityRole="button"
                accessibilityLabel={`${index + 1}. ${stop.place.name}. ${status.text}`}
                accessibilityHint={k('card.hint')}
                onPress={() => router.push(placeHref(stop.place.id))}
                style={styles.stop}
              >
                <View style={styles.number}>
                  <AppText variant="small" color="calcePuro" align="center">
                    {index + 1}
                  </AppText>
                </View>
                <View style={styles.grow}>
                  <AppText variant="cardTitle">{stop.place.name}</AppText>
                  <StatusRow text={status.text} tone={status.tone} testID={`museums-itinerary-stop-status:${stop.place.id}`} />
                </View>
              </PressableScale>
              <View style={styles.actions}>
                <Button
                  variant="link"
                  label={c('map')}
                  accessibilityHint={c('mapHint', { name: stop.place.name })}
                  onPress={() => openMap({ name: stop.place.name, coordinates: stop.place.coordinates, address: stop.place.address })}
                  testID={`museums-itinerary-map:${stop.place.id}`}
                />
              </View>
            </View>
          );
        })}
      </Card>
      <AppText variant="small" color="ombra70" testID="museums-itinerary-total">
        {`${a('itinerary.total', { distance: formatDistance(plan.totalKm, language) })} · ${plan.closedCount > 0 ? a('itinerary.closedStops', { count: plan.closedCount }) : a('itinerary.allOpen')}`}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  card: { gap: spacing.xs },
  grow: { flex: 1 },
  stop: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start', minHeight: touch.min, paddingVertical: spacing.xs },
  number: { width: 28, height: 28, borderRadius: radius.pill, backgroundColor: colors.ombra, justifyContent: 'center' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: spacing.lg, paddingLeft: 28 + spacing.md },
  leg: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xs, paddingLeft: spacing.xs },
});
