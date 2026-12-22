// La ricerca della home: un luogo di Palermo, non una casa (quella è nella scheda «Soggiorni»). Stessa
// forma di `SearchPill`; un tocco apre il catalogo dei luoghi (`/guida/luoghi`), dove si scrive.
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { useGuideT } from '@/features/guide';
import { colors, radius, shadow, spacing, touch } from '@/theme';
import { AppText, Icon, PressableScale } from '@/ui';

export function PlaceSearchPill() {
  const router = useRouter();
  const label = useGuideT('catalog')('search.label');
  return (
    <PressableScale
      testID="place-search-pill"
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => router.push('/guida/luoghi')}
      scaleTo={0.98}
      style={styles.pill}
    >
      <AppText variant="bodyStrong" numberOfLines={2} style={styles.text}>
        {label}
      </AppText>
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
  circle: { width: touch.button, height: touch.button, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.corallo },
});
