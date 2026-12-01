// I piccoli controlli di Esplora: pulsante tondo con disegno, interruttore a pillola (filtri),
// scelta fra due viste e titolo di sezione. Ciò che è solo selezionato è Ombra, mai corallo.
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius, spacing, touch } from '@/theme';
import { AppText, selectionHaptic } from '@/ui';

import { Drawing, type DrawingName } from './Drawing';

export interface RoundButtonProps {
  drawing: DrawingName;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  /** Gradi di rotazione del disegno (la freccia in giù diventa «avanti» o «indietro»). */
  rotate?: number;
  testID?: string;
}

export function RoundButton({ drawing, label, onPress, disabled = false, rotate = 0, testID }: RoundButtonProps) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.round, disabled && styles.roundDisabled, pressed && styles.pressed]}
    >
      <View style={{ transform: [{ rotate: `${rotate}deg` }] }}>
        <Drawing name={drawing} size={20} color={disabled ? colors.ombra25 : colors.ombra} />
      </View>
    </Pressable>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={() => {
        selectionHaptic();
        onPress();
      }}
      style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && !selected && styles.pressed]}
    >
      <AppText variant="bodyStrong" color={selected ? 'calce' : 'ombra'}>
        {label}
      </AppText>
    </Pressable>
  );
}

export interface SegmentedProps<K extends string> {
  options: { key: K; label: string }[];
  value: K;
  onChange: (key: K) => void;
  accessibilityLabel: string;
  style?: StyleProp<ViewStyle>;
}

export function Segmented<K extends string>({ options, value, onChange, accessibilityLabel, style }: SegmentedProps<K>) {
  return (
    <View accessibilityRole="tablist" accessibilityLabel={accessibilityLabel} style={[styles.segmented, style]}>
      {options.map((option) => {
        const selected = option.key === value;
        return (
          <Pressable
            key={option.key}
            accessibilityRole="tab"
            accessibilityLabel={option.label}
            accessibilityState={{ selected }}
            onPress={() => {
              if (!selected) selectionHaptic();
              onChange(option.key);
            }}
            style={[styles.segment, selected && styles.chipSelected]}
          >
            <AppText variant="bodyStrong" color={selected ? 'calce' : 'ombra70'}>
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

export function SectionTitle({ title, intro, children }: { title: string; intro?: string; children?: ReactNode }) {
  return (
    <View style={styles.section}>
      <AppText variant="headline" accessibilityRole="header">
        {title}
      </AppText>
      {intro ? <AppText color="ombra70">{intro}</AppText> : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  round: {
    width: touch.min,
    height: touch.min,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.ombra25,
    backgroundColor: colors.calcePuro,
  },
  roundDisabled: { borderColor: colors.ombra12 },
  pressed: { backgroundColor: colors.ombra12 },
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
  chipSelected: { backgroundColor: colors.ombra, borderColor: colors.ombra },
  segmented: {
    flexDirection: 'row',
    padding: spacing.xs,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.ombra25,
    backgroundColor: colors.calcePuro,
  },
  segment: { minHeight: touch.min, justifyContent: 'center', paddingHorizontal: spacing.lg, borderRadius: radius.pill },
  section: { gap: spacing.md },
});
