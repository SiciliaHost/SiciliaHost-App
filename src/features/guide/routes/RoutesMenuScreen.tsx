// «Percorsi suggeriti»: il megamenù a griglia 3×3 di pulsanti grandi, uno per percorso, con la
// foto di una tappa, il titolo e «N tappe · durata». Con caratteri molto grandi la griglia passa a
// due colonne e poi a una (i titoli non si tagliano mai). Sotto, l'invito a comporre la propria giornata.
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { useLanguage } from '@/i18n';
import { colors, radius, shadow, spacing } from '@/theme';
import { AppText, Button, PressableScale } from '@/ui';

import { catalogPlace, CATALOG_BY_ID } from '../catalog/data';
import { PlacePhotoView } from '../catalog/PlacePhoto';
import { formatDuration } from '../catalog/walking';
import { GuideShell } from '../components/GuideShell';
import { pickText } from '../localized';
import { useGuideT } from '../useT';

import { ROUTES } from './data';
import type { GuideRoute } from './model';
import { planRoute } from './plan';

const GAP = spacing.md;

/** 3 colonne di norma; 2 sopra 1,3× di carattere; 1 sopra 1,8×. */
export function menuColumns(fontScale: number): 1 | 2 | 3 {
  if (fontScale > 1.8) return 1;
  if (fontScale > 1.3) return 2;
  return 3;
}

export interface RouteTileProps {
  route: GuideRoute;
  width: number;
  onPress: () => void;
}

export function RouteTile({ route, width, onPress }: RouteTileProps) {
  const t = useGuideT('routes');
  const { language } = useLanguage();
  const plan = useMemo(() => planRoute(route, catalogPlace), [route]);
  const title = pickText(route.title, language);
  const meta = t('menu.meta', { stops: plan.stops.length, duration: formatDuration(plan.totalMinutes) });
  return (
    <PressableScale
      testID={`route-tile:${route.id}`}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${meta}`}
      onPress={onPress}
      scaleTo={0.97}
      style={[styles.tile, { width }]}
    >
      <PlacePhotoView photo={CATALOG_BY_ID[route.coverId]?.photo ?? null} name={title} size="thumb" style={styles.photo} />
      <View style={styles.text}>
        <AppText variant="bodyStrong">
          {title}
        </AppText>
        <AppText variant="caption" color="ombra70">
          {meta}
        </AppText>
      </View>
    </PressableScale>
  );
}

export function RoutesMenuScreen() {
  const t = useGuideT('routes');
  const router = useRouter();
  const window = useWindowDimensions();
  const [measured, setMeasured] = useState(0);
  const available = measured || window.width - spacing.gutter * 2;
  const columns = menuColumns(window.fontScale);
  const width = Math.floor((available - GAP * (columns - 1)) / columns);

  return (
    <GuideShell testID="route:guida/percorsi" title={t('title')} lead={t('lead')} art="gite" accent={colors.soleScuro}>
      <View style={styles.grid} testID="routes-menu" onLayout={(event) => setMeasured(Math.floor(event.nativeEvent.layout.width))}>
        {ROUTES.map((route) => (
          <RouteTile key={route.id} route={route} width={width} onPress={() => router.push({ pathname: '/guida/percorsi/[id]', params: { id: route.id } })} />
        ))}
      </View>
      <AppText variant="small" color="ombra70">
        {t('menu.estimate')}
      </AppText>
      <AppText variant="caption" color="ombra70">
        {t('menu.photos')}
      </AppText>
      <View style={styles.cta}>
        <AppText variant="headline" accessibilityRole="header">
          {t('menu.dayTitle')}
        </AppText>
        <AppText color="ombra70">{t('menu.dayBody')}</AppText>
        <Button label={t('menu.dayAction')} onPress={() => router.push('/guida/giornata')} testID="routes-day-cta" />
        <Button variant="secondary" label={t('menu.places')} onPress={() => router.push('/guida/luoghi')} testID="routes-places-link" />
      </View>
    </GuideShell>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  tile: { backgroundColor: colors.calcePuro, borderRadius: radius.soft, borderWidth: 1, borderColor: colors.ombra25, padding: spacing.sm, gap: spacing.sm, ...shadow.soft },
  photo: { width: '100%', height: undefined, aspectRatio: 1, borderRadius: radius.window },
  text: { gap: 2, paddingHorizontal: 2, paddingBottom: 2 },
  cta: { gap: spacing.md, marginTop: spacing.sm },
});
