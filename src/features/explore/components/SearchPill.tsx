// La ricerca come una pillola sola: dove, quando, in quanti. Un tocco apre il foglio con gli
// stessi controlli, così le case restano nel primo schermo.
import { StyleSheet, View } from 'react-native';

import { useLanguage } from '@/i18n';
import { colors, radius, shadow, spacing } from '@/theme';
import { AppText, Icon, PressableScale } from '@/ui';

import { dateSpan } from '../dates';
import { useT } from '../i18n';
import type { SearchQuery } from '../params';

export function SearchPill({ query, onPress }: { query: SearchQuery; onPress: () => void }) {
  const t = useT('searchBar');
  const { language } = useLanguage();
  const where = query.zone || t('summaryWhere');
  const dates = query.checkIn ? dateSpan(query.checkIn, query.checkOut, language) : null;
  const guests = query.guests ? t('guestsCount', { count: query.guests }) : t('guestsLabel');

  return (
    <PressableScale
      testID="search-pill"
      accessibilityRole="button"
      accessibilityLabel={`${t('title')}: ${[where, dates ?? t('summaryAnyDates'), guests].join(', ')}`}
      onPress={onPress}
      scaleTo={0.98}
      style={styles.pill}
    >
      <View style={styles.text}>
        <AppText variant="bodyStrong" numberOfLines={1}>
          {where}
        </AppText>
        <AppText variant="small" color="ombra70" numberOfLines={2}>
          {dates ? <AppText variant="date" color="ombra70">{dates}</AppText> : t('summaryAnyDates')}
          {` · ${guests}`}
        </AppText>
      </View>
      <View style={styles.circle}>
        <Icon name="search" color={colors.calcePuro} />
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingLeft: spacing.xl,
    paddingRight: spacing.sm,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.ombra25,
    backgroundColor: colors.calcePuro,
    ...shadow.soft,
  },
  text: { flex: 1 },
  circle: { width: 48, height: 48, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.corallo },
});
