// Pulsante a pillola. `primary` (corallo) è l'unico invito all'azione: uno per schermata.
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius, spacing, touch, type ColorName } from '@/theme';

import { AppText } from './Text';

export type ButtonVariant = 'primary' | 'secondary' | 'link';

export interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  icon?: ReactNode;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

const TEXT_COLOR: Record<ButtonVariant, ColorName> = { primary: 'calcePuro', secondary: 'ombra', link: 'ombra' };

export function Button({ label, onPress, variant = 'primary', loading = false, disabled = false, icon, accessibilityHint, style, testID }: ButtonProps) {
  const inactive = disabled || loading;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [styles.base, styles[variant], pressed && pressedStyles[variant], disabled && styles.disabled, style]}
    >
      <View style={styles.content}>
        {loading ? <ActivityIndicator color={colors[TEXT_COLOR[variant]]} /> : icon}
        <AppText variant="button" color={TEXT_COLOR[variant]} align="center" style={[styles.label, variant === 'link' && styles.linkLabel]}>
          {label}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: touch.button, borderRadius: radius.pill, paddingHorizontal: spacing.xl, paddingVertical: spacing.md, justifyContent: 'center' },
  content: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  label: { flexShrink: 1 },
  primary: { backgroundColor: colors.corallo },
  secondary: { backgroundColor: colors.calcePuro, borderWidth: 1, borderColor: colors.ombra25 },
  link: { backgroundColor: 'transparent', paddingHorizontal: spacing.sm, minHeight: touch.min },
  linkLabel: { textDecorationLine: 'underline', textDecorationColor: colors.sole },
  disabled: { opacity: 0.5 },
});

const pressedStyles = StyleSheet.create({
  primary: { backgroundColor: colors.coralloFondo },
  secondary: { backgroundColor: colors.ombra12 },
  link: { opacity: 0.6 },
});
