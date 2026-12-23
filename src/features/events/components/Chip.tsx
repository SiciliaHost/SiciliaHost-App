// La pillola di scelta: filtro (una scelta) o casella (più scelte). Selezionato è Ombra, mai
// corallo (il corallo vuol dire solo «fai questo»).
import { StyleSheet } from 'react-native';

import { colors, fonts, radius, spacing, touch } from '@/theme';
import { AppText, PressableScale } from '@/ui';

export interface ChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** `checkbox` quando se ne possono accendere più d'una. */
  role?: 'button' | 'checkbox';
  disabled?: boolean;
  /** Per la pillola che apre un pannello sotto di sé (le date). */
  expanded?: boolean;
}

export function Chip({ label, selected, onPress, role = 'button', disabled = false, expanded }: ChipProps) {
  return (
    <PressableScale
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityState={role === 'checkbox' ? { checked: selected, disabled } : { selected, disabled, expanded }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.chip, selected && styles.selected, disabled && styles.disabled]}
    >
      <AppText variant="small" color={selected ? 'calce' : 'ombra'} style={styles.label}>
        {label}
      </AppText>
    </PressableScale>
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
  disabled: { opacity: 0.45 },
  label: { fontFamily: fonts.bodyBold },
});
