// Le tre porte della guida «da esplorare», nella home e sotto i sei mondi della scheda Palermo: il catalogo dei
// luoghi, i percorsi suggeriti e «La tua giornata». Pulsanti grandi con icona e titolo, come le altre
// scorciatoie della Guida; tre in fila, o uno per riga dove una parola del titolo non starebbe intera.
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { colors, radius, shadow, spacing, touch } from '@/theme';
import { AppText, Icon, PressableScale, type IconName } from '@/ui';

import { useGuideT } from '../useT';

const ENTRIES: { key: 'catalog' | 'routes' | 'day'; href: '/guida/luoghi' | '/guida/percorsi' | '/guida/giornata'; icon: IconName }[] = [
  { key: 'catalog', href: '/guida/luoghi', icon: 'pin' },
  { key: 'routes', href: '/guida/percorsi', icon: 'directions' },
  { key: 'day', href: '/guida/giornata', icon: 'calendar' },
];

/** Larghezza media di un carattere del titolo in fila (Karla Bold 14, come nella barra). */
const CHAR_WIDTH = 7.6;
const GAP = spacing.md;
const TILE_PADDING = spacing.sm;

/** Uno per riga se la parola più lunga dei titoli non sta intera in un terzo della larghezza. */
export function stackShortcuts(titles: string[], available: number, fontScale: number): boolean {
  const longest = Math.max(...titles.flatMap((title) => title.split(/\s+/)).map((word) => word.length));
  const tile = (available - GAP * (titles.length - 1)) / titles.length;
  return longest * CHAR_WIDTH * Math.max(fontScale, 1) > tile - TILE_PADDING * 2 - 2;
}

export function GuideShortcuts() {
  const t = useGuideT();
  const router = useRouter();
  const { fontScale, width } = useWindowDimensions();
  const [measured, setMeasured] = useState(0);
  const available = measured || width - spacing.gutter * 2;
  const stacked = stackShortcuts(ENTRIES.map(({ key }) => t(`${key}.title`)), available, fontScale);

  return (
    <View testID="guide-shortcuts" style={[styles.row, stacked && styles.stacked]} onLayout={(event) => setMeasured(Math.floor(event.nativeEvent.layout.width))}>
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
            <AppText variant={stacked ? 'cardTitle' : 'bodyStrong'} style={stacked ? styles.labelStacked : styles.label}>
              {title}
            </AppText>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: GAP },
  stacked: { flexDirection: 'column' },
  tile: {
    gap: spacing.sm,
    borderRadius: radius.window,
    borderWidth: 1,
    borderColor: colors.ombra,
    backgroundColor: colors.calcePuro,
    ...shadow.sun,
  },
  tileColumn: { flex: 1, minHeight: touch.button * 2, paddingVertical: spacing.md, paddingHorizontal: TILE_PADDING, alignItems: 'center' },
  tileStacked: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.sm },
  icon: { width: 48, height: 48, borderRadius: radius.pill, backgroundColor: colors.ombra, alignItems: 'center', justifyContent: 'center' },
  label: { textAlign: 'center', fontSize: 14, lineHeight: 18 },
  labelStacked: { flex: 1 },
});
