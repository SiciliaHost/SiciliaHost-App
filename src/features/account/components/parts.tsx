// Pezzi piccoli condivisi dalle schermate dell'account.
import { Children, Fragment, type ReactNode } from 'react';
import { Image, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius, spacing, touch } from '@/theme';
import { AppText, Icon, type IconName } from '@/ui';

/** Messaggio sotto un modulo: gli errori sono annunciati subito, le conferme con calma. */
export function Notice({ text, tone = 'error' }: { text: string | null | undefined; tone?: 'error' | 'info' }) {
  if (!text) return null;
  return (
    <AppText
      variant="small"
      color={tone === 'error' ? 'coralloFondo' : 'ombra70'}
      accessibilityRole={tone === 'error' ? 'alert' : undefined}
      accessibilityLiveRegion="polite"
    >
      {text}
    </AppText>
  );
}

export interface ListRowProps {
  title: string;
  detail?: string;
  icon?: IconName;
  /** Riga di una scelta: mostra la spunta al posto della freccia. */
  selected?: boolean;
  onPress: () => void;
}

/** Riga di un elenco raggruppato (menu e scelte). */
export function ListRow({ title, detail, icon, selected, onPress }: ListRowProps) {
  const choice = selected !== undefined;
  return (
    <Pressable
      accessibilityRole={choice ? 'radio' : 'button'}
      accessibilityLabel={detail ? `${title}. ${detail}` : title}
      accessibilityState={choice ? { checked: selected, selected } : undefined}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {icon ? <Icon name={icon} color={colors.verde} /> : null}
      <View style={styles.rowText}>
        <AppText variant={selected ? 'bodyStrong' : 'body'}>{title}</AppText>
        {detail ? (
          <AppText variant="small" color="ombra70">
            {detail}
          </AppText>
        ) : null}
      </View>
      {choice ? selected ? <Icon name="check" /> : <View style={styles.checkSpace} /> : <Icon name="forward" color={colors.ombra45} />}
    </Pressable>
  );
}

/** Elenco con filetti: un solo contenitore, non una scheda per voce. */
export function ListGroup({ children, label, radios }: { children: ReactNode; label?: string; radios?: boolean }) {
  return (
    <View accessibilityRole={radios ? 'radiogroup' : undefined} accessibilityLabel={label} style={styles.group}>
      {Children.toArray(children).map((child, index) => (
        <Fragment key={index}>
          {index > 0 ? <View style={styles.separator} /> : null}
          {child}
        </Fragment>
      ))}
    </View>
  );
}

/** Copertina di una casa; senza foto resta un riquadro neutro con l'icona. */
export function Cover({ uri, style }: { uri?: string | null; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.cover, style]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {uri ? <Image source={{ uri }} style={styles.coverImage} resizeMode="cover" /> : <Icon name="home" color={colors.ombra45} />}
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    backgroundColor: colors.calcePuro,
    borderRadius: radius.soft,
    borderWidth: 1,
    borderColor: colors.ombra12,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: touch.button + 4,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.ombra12 },
  pressed: { backgroundColor: colors.ombra12 },
  rowText: { flex: 1 },
  checkSpace: { width: 24, height: 24 },
  cover: { width: 64, height: 64, borderRadius: radius.soft, backgroundColor: colors.ombra12, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  coverImage: { width: '100%', height: '100%' },
});
