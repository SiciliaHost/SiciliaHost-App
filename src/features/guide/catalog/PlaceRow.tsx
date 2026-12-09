// Una riga dell'elenco: miniatura, nome, quartiere e tipo, una riga di testo, quanto ci si ferma e,
// se gli orari sono verificati, «aperto ora». Tutta la riga è un pulsante che apre la scheda.
import { StyleSheet, View } from 'react-native';

import { useLanguage } from '@/i18n';
import { colors, radius, shadow, spacing } from '@/theme';
import { AppText, Icon, PressableScale } from '@/ui';

import { pickText } from '../localized';
import { useGuideT } from '../useT';

import { isOpenAt } from './logic';
import { PlacePhotoView } from './PlacePhoto';
import type { CatalogPlace } from './types';
import { formatDuration } from './walking';

export interface PlaceRowProps {
  place: CatalogPlace;
  now: Date;
  onPress: () => void;
  testID?: string;
}

export function PlaceRow({ place, now, onPress, testID }: PlaceRowProps) {
  const t = useGuideT('catalog');
  const { language } = useLanguage();
  const open = isOpenAt(place, now);
  const category = t(`cat.${place.category}`);
  return (
    <PressableScale
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={`${place.name}. ${category}, ${place.zone}`}
      accessibilityHint={t('card.hint')}
      onPress={onPress}
      scaleTo={0.98}
      style={styles.row}
    >
      <PlacePhotoView photo={place.photo} name={place.name} size="thumb" />
      <View style={styles.body}>
        <AppText variant="cardTitle">{place.name}</AppText>
        <AppText variant="small" color="ombra70">
          {`${category} · ${place.zone}`}
        </AppText>
        <AppText variant="small" numberOfLines={3}>
          {pickText(place.summary, language)}
        </AppText>
        <View style={styles.meta}>
          <View style={styles.metaItem}>
            <Icon name="clock" size={16} color={colors.ombra70} />
            <AppText variant="caption" color="ombra70">
              {t('card.visit', { duration: formatDuration(place.visitMinutes) })}
            </AppText>
          </View>
          {open === true ? (
            <AppText variant="caption" color="verde" testID={testID ? `${testID}-open` : undefined}>
              {t('card.openNow')}
            </AppText>
          ) : null}
        </View>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md, backgroundColor: colors.calcePuro, borderRadius: radius.soft, borderWidth: 1, borderColor: colors.ombra12, padding: spacing.md, ...shadow.soft },
  body: { flex: 1, gap: 2 },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: spacing.md, rowGap: 2, marginTop: spacing.xs },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
