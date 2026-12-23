// La pillola di scelta di un filtro: almeno 44 pt, stato «selezionato». Ciò che è scelto è Ombra,
// mai corallo.
import { Pressable, StyleSheet } from 'react-native';

import { colors, radius, spacing, touch } from '@/theme';

import { selectionHaptic } from './haptics';
import { AppText } from './Text';

export interface ChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
}

export function Chip({ label, selected, onPress }: ChipProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={() => {
        selectionHaptic();
        onPress();
      }}
      style={({ pressed }) => [styles.chip, selected && styles.selected, pressed && !selected && styles.pressed]}
    >
      <AppText variant="bodyStrong" color={selected ? 'calce' : 'ombra'}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: touch.min,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.ombra25,
    backgroundColor: colors.calcePuro,
  },
  selected: { backgroundColor: colors.ombra, borderColor: colors.ombra },
  pressed: { backgroundColor: colors.ombra12 },
});
