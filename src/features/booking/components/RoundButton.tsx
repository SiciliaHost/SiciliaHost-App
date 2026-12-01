// Il bottone tondo con un disegno: mese prima e dopo, un ospite in più o in meno.
import { StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { colors, radius, touch } from '@/theme';
import { PressableScale } from '@/ui';

const SHAPES = {
  previous: 'M14.5 5.5 8 12l6.5 6.5',
  next: 'M9.5 5.5 16 12l-6.5 6.5',
  minus: 'M6 12h12',
  plus: 'M6 12h12M12 6v12',
} as const;

export interface RoundButtonProps {
  shape: keyof typeof SHAPES;
  label: string;
  onPress: () => void;
  disabled?: boolean;
}

export function RoundButton({ shape, label, onPress, disabled = false }: RoundButtonProps) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, disabled && styles.disabled]}
      pressedStyle={styles.pressed}
    >
      <Svg viewBox="0 0 24 24" width={22} height={22}>
        <Path d={SHAPES[shape]} fill="none" stroke={colors.ombra} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: {
    width: touch.min,
    height: touch.min,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.ombra25,
    backgroundColor: colors.calcePuro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { backgroundColor: colors.calce },
  disabled: { opacity: 0.35 },
});
