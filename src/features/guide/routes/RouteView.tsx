// Un percorso a tappe: numeri, tempi a piedi stimati fra una tappa e l'altra, mappa del tragitto e
// il collegamento alla scheda di ogni luogo. Lo usano sia i percorsi suggeriti sia «La tua giornata».
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { useLanguage } from '@/i18n';
import { TransitButton } from '@/features/transit';
import { colors, radius, shadow, spacing } from '@/theme';
import { AppText, Icon, MapView, PressableScale, type MapPin } from '@/ui';

import { placeHref } from '../catalog/data';
import { isOpenAt } from '../catalog/logic';
import { atRome } from './wizard';
import { formatDuration } from '../catalog/walking';
import { distanceLabel } from '../geo';
import { pickText } from '../localized';
import { useGuideT } from '../useT';

import type { PlannedRoute, PlannedStop } from './plan';

function StopStatus({ stop, route, now }: { stop: PlannedStop; route: PlannedRoute['route']; now: Date }) {
  const t = useGuideT('routes');
  // Con un orario di partenza si controlla all'arrivo; altrimenti «adesso».
  let at = now;
  if (route.kind === 'custom' && route.day && stop.arrive) {
    const [h, m] = stop.arrive.split(':').map(Number);
    at = atRome(route.day, h * 60 + m);
  }
  const open = isOpenAt(stop.place, at);
  if (open === null) return null;
  return (
    <AppText variant="caption" color={open ? 'verde' : 'soleScuro'} testID={`stop-${stop.place.id}-status`}>
      {open ? t(route.kind === 'custom' ? 'stop.openAtArrival' : 'stop.openNow') : t(route.kind === 'custom' ? 'stop.closedAtArrival' : 'stop.closedNow')}
    </AppText>
  );
}

export function RouteView({ plan, now }: { plan: PlannedRoute; now: Date }) {
  const t = useGuideT('routes');
  const router = useRouter();
  const { language } = useLanguage();

  const pins: MapPin[] = plan.stops.map((stop, index) => ({
    id: stop.place.id,
    lat: stop.place.coordinates.lat,
    lng: stop.place.coordinates.lng,
    label: String(index + 1),
    accessibilityLabel: `${index + 1}. ${stop.place.name}`,
  }));
  const path = plan.stops.map((stop) => [stop.place.coordinates.lat, stop.place.coordinates.lng] as [number, number]);

  return (
    <View style={styles.root}>
      <View style={styles.summary} testID="route-summary" accessible accessibilityLabel={t('summary.label', { stops: plan.stops.length, walk: formatDuration(plan.walkMinutes), total: formatDuration(plan.totalMinutes) })}>
        <View style={styles.fact}>
          <AppText variant="headline">{plan.stops.length}</AppText>
          <AppText variant="caption" color="ombra70">
            {t('summary.stops')}
          </AppText>
        </View>
        <View style={styles.fact}>
          <AppText variant="headline">{formatDuration(plan.walkMinutes)}</AppText>
          <AppText variant="caption" color="ombra70">
            {t('summary.walk')}
          </AppText>
        </View>
        <View style={styles.fact}>
          <AppText variant="headline">{formatDuration(plan.totalMinutes)}</AppText>
          <AppText variant="caption" color="ombra70">
            {t('summary.total')}
          </AppText>
        </View>
      </View>

      {pins.length > 0 ? <MapView mode="pins" pins={pins} path={path} onPinPress={(id) => router.push(placeHref(id))} accessibilityLabel={t('map.label')} style={styles.map} /> : null}
      <AppText variant="caption" color="ombra70">
        {t('map.note')}
      </AppText>

      <View style={styles.stops}>
        {plan.stops.map((stop, index) => (
          <View key={`${stop.place.id}-${index}`} style={styles.stopBlock}>
            {stop.leg ? (
              <View style={styles.leg} testID={`leg:${index}`}>
                <Icon name="forward" size={16} color={colors.ombra70} />
                <AppText variant="small" color={stop.longLeg ? 'soleScuro' : 'ombra70'} style={styles.legText}>
                  {stop.longLeg
                    ? t('leg.long', { minutes: stop.leg.minutes, distance: distanceLabel(stop.place.coordinates, { kind: 'center', coordinates: plan.stops[index - 1].place.coordinates }, language) })
                    : t('leg.walk', { minutes: stop.leg.minutes, distance: distanceLabel(stop.place.coordinates, { kind: 'center', coordinates: plan.stops[index - 1].place.coordinates }, language) })}
                </AppText>
              </View>
            ) : null}
            {stop.longLeg ? (
              <TransitButton destination={{ name: stop.place.name, lat: stop.place.coordinates.lat, lng: stop.place.coordinates.lng }} testID={`leg:${index}-transit`} />
            ) : null}
            <PressableScale
              testID={`stop:${stop.place.id}`}
              accessibilityRole="button"
              accessibilityLabel={`${index + 1}. ${stop.place.name}`}
              accessibilityHint={t('stop.hint')}
              onPress={() => router.push(placeHref(stop.place.id))}
              scaleTo={0.98}
              style={styles.stop}
            >
              <View style={styles.number}>
                <AppText variant="bodyStrong">{index + 1}</AppText>
              </View>
              <View style={styles.stopBody}>
                <AppText variant="cardTitle">{stop.place.name}</AppText>
                <AppText variant="small" color="ombra70">
                  {stop.place.zone}
                </AppText>
                {stop.stop.lunch ? (
                  <AppText variant="small" color="verde">
                    {t('stop.lunch')}
                  </AppText>
                ) : null}
                {stop.stop.note ? <AppText variant="small">{pickText(stop.stop.note, language)}</AppText> : null}
                <View style={styles.times}>
                  {stop.arrive && stop.depart ? (
                    <AppText variant="date" testID={`stop-${stop.place.id}-time`}>{`${stop.arrive}–${stop.depart}`}</AppText>
                  ) : (
                    <AppText variant="small" color="ombra70">
                      {t('stop.stay', { duration: formatDuration(stop.stayMinutes) })}
                    </AppText>
                  )}
                  <StopStatus stop={stop} route={plan.route} now={now} />
                </View>
              </View>
            </PressableScale>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.md },
  summary: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.lg, backgroundColor: colors.calcePuro, borderRadius: radius.soft, borderWidth: 1, borderColor: colors.ombra12, padding: spacing.lg, ...shadow.soft },
  fact: { gap: 2, minWidth: 80 },
  map: { aspectRatio: 1 },
  stops: { gap: spacing.sm },
  stopBlock: { gap: spacing.sm },
  leg: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingLeft: spacing.md },
  legText: { flex: 1 },
  stop: { flexDirection: 'row', gap: spacing.md, backgroundColor: colors.calcePuro, borderRadius: radius.soft, borderWidth: 1, borderColor: colors.ombra12, padding: spacing.md, ...shadow.soft },
  number: { width: 36, height: 36, borderRadius: radius.pill, backgroundColor: colors.soleVelo, alignItems: 'center', justifyContent: 'center' },
  stopBody: { flex: 1, gap: 2 },
  times: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: spacing.md, rowGap: 2, marginTop: spacing.xs },
});
