// Le tre porte della guida «da esplorare», sotto i sei mondi della scheda Palermo: il catalogo dei
// luoghi, i percorsi suggeriti e «La tua giornata». Pulsanti grandi con icona e titolo, come le altre
// scorciatoie della Guida; tre in fila sul telefono, uno per riga con i caratteri molto grandi.
import { useRouter } from 'expo-router';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { colors, radius, shadow, spacing, touch } from '@/theme';
import { AppText, Icon, PressableScale, type IconName } from '@/ui';

import { useGuideT } from '../useT';

const ENTRIES: { key: 'catalog' | 'routes' | 'day'; href: '/guida/luoghi' | '/guida/percorsi' | '/guida/giornata'; icon: IconName }[] = [
  { key: 'catalog', href: '/guida/luoghi', icon: 'pin' },
  { key: 'routes', href: '/guida/percorsi', icon: 'directions' },
  { key: 'day', href: '/guida/giornata', icon: 'calendar' },
];

/** Oltre questa scala dei caratteri i titoli non stanno in tre colonne: uno per riga. */
const STACK_FONT_SCALE = 1.3;

export function GuideShortcuts() {
  const t = useGuideT();
  const router = useRouter();
  const { fontScale } = useWindowDimensions();
  const stacked = fontScale > STACK_FONT_SCALE;

  return (
    <View testID="guide-shortcuts" style={[styles.row, stacked && styles.stacked]}>
      {ENTRIES.map(({ key, href, icon }) => {
        const title = t(`${key}.title`);
        return (
          <PressableScale
            key={key}
            testID={`guide-shortcut:${key}`}
            accessibilityRole="button"
            accessibilityLabel={title}
            onPress={() => router.push(href)}
            scaleTo={0.97}
            style={[styles.tile, stacked ? styles.tileStacked : styles.tileColumn]}
          >
            <View style={styles.icon}>
              <Icon name={icon} size={26} color={colors.calcePuro} />
            </View>
            <AppText variant="cardTitle" style={stacked ? styles.labelStacked : styles.label}>
              {title}
            </AppText>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md },
  stacked: { flexDirection: 'column' },
  tile: {
    minHeight: touch.button * 2,
    padding: spacing.md,
    gap: spacing.sm,
    borderRadius: radius.window,
    borderWidth: 1,
    borderColor: colors.ombra,
    backgroundColor: colors.calcePuro,
    ...shadow.sun,
  },
  tileColumn: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tileStacked: { flexDirection: 'row', alignItems: 'center' },
  icon: { width: 48, height: 48, borderRadius: radius.pill, backgroundColor: colors.ombra, alignItems: 'center', justifyContent: 'center' },
  label: { textAlign: 'center' },
  labelStacked: { flex: 1 },
});
