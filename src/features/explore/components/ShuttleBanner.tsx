// La navetta dall'aeroporto, uguale per tutte le case e mostrata dal sito su ogni annuncio. Una
// riga che si apre al tocco, così la casa resta in primo piano.
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  SHUTTLE_NIGHT_FROM_HOUR,
  SHUTTLE_NIGHT_TO_HOUR,
  SHUTTLE_PRICE_PALERMO,
  SHUTTLE_PRICE_PALERMO_PEAK,
  SHUTTLE_PRICE_TRAPANI,
} from '@/site/shuttle';
import { colors, radius, spacing, touch } from '@/theme';
import { AppText } from '@/ui';

import { useT } from '../i18n';
import { Drawing } from './Drawing';

const hour = (h: number) => `${String(h).padStart(2, '0')}:00`;

// In mono solo le tariffe (regola del biglietto).
const fare = (chunks: ReactNode) => (
  <AppText key={String(chunks)} variant="price">
    {chunks}
  </AppText>
);

export function ShuttleBanner() {
  const t = useT('shuttle');
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.root}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('bannerTitle')}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={styles.summary}
      >
        <Drawing name="van" />
        <AppText variant="cardTitle" style={styles.title}>
          {t('bannerTitle')}
        </AppText>
        <View style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }}>
          <Drawing name="chevron" size={20} color={colors.ombra} />
        </View>
      </Pressable>
      {open ? (
        <View style={styles.details}>
          <AppText variant="small" color="ombra70">
            {t('bannerIntro')}
          </AppText>
          <AppText variant="small" color="ombra70">
            {t.rich('palermoRates', {
              standard: SHUTTLE_PRICE_PALERMO,
              peak: SHUTTLE_PRICE_PALERMO_PEAK,
              from: hour(SHUTTLE_NIGHT_FROM_HOUR),
              to: hour(SHUTTLE_NIGHT_TO_HOUR),
              m: fare,
            })}
          </AppText>
          <AppText variant="small" color="ombra70">
            {t.rich('trapaniRate', { price: SHUTTLE_PRICE_TRAPANI, m: fare })}
          </AppText>
          <AppText variant="small" color="ombra45">
            {t('bannerNote')}
          </AppText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { borderRadius: radius.soft, borderWidth: 1, borderColor: colors.ombra12, backgroundColor: colors.calcePuro },
  summary: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: touch.button, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  title: { flex: 1 },
  details: { gap: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: spacing.lg },
});
