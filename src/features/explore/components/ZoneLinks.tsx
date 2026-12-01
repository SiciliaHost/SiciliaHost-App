// «Case vacanza per zona» e «Altre zone»: pillole con il numero di case, un elenco e non una fascia.
import { StyleSheet, View } from 'react-native';

import { zonePlace, type Zone } from '@/site/zones';
import { colors, radius, spacing, touch } from '@/theme';
import { AppText, PressableScale } from '@/ui';

import { useT } from '../i18n';
import { SectionTitle } from './Controls';

export interface ZoneLinksProps {
  zones: Zone[];
  title: string;
  intro?: string;
  onPress: (slug: string) => void;
  /** Il nome breve di una zona (di norma `useZoneTexts().label`). */
  label?: (zone: Zone) => string;
}

export function ZoneLinks({ zones, title, intro, onPress, label = (zone) => zonePlace(zone.parts) }: ZoneLinksProps) {
  const t = useT('home');
  if (zones.length === 0) return null;
  return (
    <SectionTitle title={title} intro={intro}>
      <View style={styles.list}>
        {zones.map((zone) => {
          const name = label(zone);
          const count = t('resultsCount', { count: zone.propertyIds.length });
          return (
            <PressableScale
              key={zone.slug}
              accessibilityRole="button"
              accessibilityLabel={`${name}, ${count}`}
              onPress={() => onPress(zone.slug)}
              style={styles.pill}
            >
              <AppText variant="bodyStrong">{name}</AppText>
              <AppText variant="small" color="ombra45">
                {count}
              </AppText>
            </PressableScale>
          );
        })}
      </View>
    </SectionTitle>
  );
}

const styles = StyleSheet.create({
  list: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  pill: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: touch.min,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.ombra25,
    backgroundColor: colors.calcePuro,
  },
});
