// Filtri a pillole: ognuno è un pulsante con stato «selezionato», almeno 44 pt, che va a capo
// invece di scorrere di lato (niente controlli nascosti fuori schermo).
import { StyleSheet, View } from 'react-native';

import { colors, radius, spacing, touch } from '@/theme';
import { AppText, PressableScale, selectionHaptic } from '@/ui';

export interface ChipOption<T extends string> {
  id: T;
  label: string;
}

export interface FilterChipsProps<T extends string> {
  options: ChipOption<T>[];
  value: T;
  onChange: (id: T) => void;
  accessibilityLabel: string;
  testID?: string;
}

export function FilterChips<T extends string>({ options, value, onChange, accessibilityLabel, testID }: FilterChipsProps<T>) {
  return (
    <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel} testID={testID}>
      {options.map((option) => {
        const selected = option.id === value;
        return (
          <PressableScale
            key={option.id}
            haptic={false}
            testID={testID ? `${testID}:${option.id}` : undefined}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ selected, checked: selected }}
            onPress={() => {
              selectionHaptic();
              onChange(option.id);
            }}
            scaleTo={0.97}
            style={[styles.chip, selected ? styles.selected : styles.idle]}
          >
            <AppText variant="small" color={selected ? 'calcePuro' : 'ombra'} style={styles.label}>
              {option.label}
            </AppText>
          </PressableScale>
        );
      })}
    </View>
  );
}

/** Un'opzione che si accende e si spegne (per esempio «Aperti ora»). */
export function ToggleChip({ label, value, onChange, testID }: { label: string; value: boolean; onChange: (next: boolean) => void; testID?: string }) {
  return (
    <PressableScale
      haptic={false}
      testID={testID}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      onPress={() => {
        selectionHaptic();
        onChange(!value);
      }}
      scaleTo={0.97}
      style={[styles.chip, styles.toggle, value ? styles.toggleOn : styles.idle]}
    >
      <View style={[styles.dot, value && styles.dotOn]} />
      <AppText variant="small" color="ombra" style={styles.label}>
        {label}
      </AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  // Larghezza piena: dentro un `FilterGroup` (una riga) le pillole devono comunque andare a capo.
  row: { width: '100%', flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { minHeight: touch.min, borderRadius: radius.pill, paddingHorizontal: spacing.lg, justifyContent: 'center', borderWidth: 1 },
  idle: { backgroundColor: colors.calcePuro, borderColor: colors.ombra25 },
  selected: { backgroundColor: colors.ombra, borderColor: colors.ombra },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, alignSelf: 'flex-start' },
  toggleOn: { backgroundColor: colors.verdeVelo, borderColor: colors.verde },
  dot: { width: 12, height: 12, borderRadius: 6, borderWidth: 1.5, borderColor: colors.ombra70 },
  dotOn: { backgroundColor: colors.verde, borderColor: colors.verde },
  label: { flexShrink: 1 },
});
