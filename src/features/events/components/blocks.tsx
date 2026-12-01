// Blocchi di lettura condivisi dalle schermate dell'area D.
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, fonts, radius, spacing } from '@/theme';
import { AppText, PressableScale, type AppTextProps } from '@/ui';

/** Un titolo di sezione e il suo contenuto: più aria sopra il blocco che sotto il titolo. */
export function Section({ title, children, style }: { title: string; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.section, style]}>
      <AppText variant="headline" accessibilityRole="header">
        {title}
      </AppText>
      {children}
    </View>
  );
}

/** Un testo scritto dall'host o preso dal server: gli «a capo» diventano capoversi, si seleziona. */
export function Paragraphs({ text, ...props }: { text: string } & AppTextProps) {
  return (
    <View style={styles.paragraphs}>
      {text
        .split(/\n+/)
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line, index) => (
          <AppText key={index} selectable {...props}>
            {line}
          </AppText>
        ))}
    </View>
  );
}

/** Elenco con il punto Sole disegnato (mai un carattere come segnaposto). */
export function BulletList({ items }: { items: string[] }) {
  return (
    <View style={styles.list}>
      {items.map((item, index) => (
        <View key={index} style={styles.item}>
          <View style={styles.dot} accessibilityElementsHidden importantForAccessibility="no" />
          <AppText style={styles.itemText}>{item}</AppText>
        </View>
      ))}
    </View>
  );
}

/** Un'informazione: nome sopra, valore sotto. Tra una e l'altra un filetto. */
export function Fact({ label, children, first = false }: { label: string; children: ReactNode; first?: boolean }) {
  return (
    <View style={[styles.fact, !first && styles.rule]}>
      <AppText variant="caption" color="ombra45">
        {label}
      </AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md, marginTop: spacing.md },
  paragraphs: { gap: spacing.md },
  list: { gap: spacing.sm },
  item: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  // Allineato alla prima riga del testo (interlinea 24).
  dot: { width: 8, height: 8, borderRadius: radius.pill, backgroundColor: colors.sole, marginTop: 8 },
  itemText: { flex: 1 },
  fact: { gap: spacing.xs },
  rule: { borderTopWidth: 1, borderTopColor: colors.ombra12, paddingTop: spacing.md },
  link: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  linkText: { textDecorationLine: 'underline', textDecorationColor: colors.sole },
  pill: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.postcard, borderWidth: 1, borderColor: colors.ombra },
  pillText: { fontFamily: fonts.bodyBold },
});

/** Un link dentro il testo (fonti, credito della foto): sottolineato in Sole, bersaglio da 44. */
export function TextLink({ label, onPress, color = 'ombra', accessibilityHint }: { label: string; onPress: () => void; color?: AppTextProps['color']; accessibilityHint?: string }) {
  return (
    <PressableScale
      accessibilityRole="link"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      scaleTo={0.98}
      style={styles.link}
    >
      <AppText variant="bodyStrong" color={color} style={styles.linkText}>
        {label}
      </AppText>
    </PressableScale>
  );
}

/** Un nome dentro un contorno: gli artisti di un evento. Non si tocca. */
export function Pill({ label }: { label: string }) {
  return (
    <View style={styles.pill}>
      <AppText variant="small" style={styles.pillText}>
        {label}
      </AppText>
    </View>
  );
}
