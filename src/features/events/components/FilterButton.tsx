// Il pulsante di un filtro che si sceglie in un foglio (categoria, date): pillola con il valore
// scelto e una freccia. Scelto è Ombra, mai corallo (il corallo vuol dire solo «fai questo»).
import { StyleSheet, View } from 'react-native';

import { Drawing, type DrawingName } from '@/features/explore/components/Drawing';
import { colors, radius, spacing, touch } from '@/theme';
import { AppText, PressableScale } from '@/ui';

export interface FilterButtonProps {
  label: string;
  /** Il disegno davanti al testo (il calendario per le date). */
  drawing?: DrawingName;
  selected: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
  testID?: string;
}

export function FilterButton({ label, drawing, selected, onPress, accessibilityLabel, testID }: FilterButtonProps) {
  const ink = selected ? colors.calce : colors.ombra;
  return (
    <PressableScale
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      style={[styles.button, selected && styles.selected]}
    >
      <View style={styles.row}>
        {drawing ? <Drawing name={drawing} size={20} color={ink} /> : null}
        <AppText variant="bodyStrong" color={selected ? 'calce' : 'ombra'} numberOfLines={1} style={styles.label}>
          {label}
        </AppText>
        <Drawing name="chevron" size={18} color={ink} />
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: touch.min,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.ombra25,
    backgroundColor: colors.calcePuro,
    flexShrink: 1,
  },
  selected: { backgroundColor: colors.ombra, borderColor: colors.ombra },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  label: { flexShrink: 1 },
});
