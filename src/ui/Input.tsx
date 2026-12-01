// Campo di testo del registro di navigazione: etichetta sopra, riquadro, errore sotto.
import { useState, type ComponentProps } from 'react';
import { StyleSheet, TextInput, View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';

import { colors, radius, spacing, touch, type } from '@/theme';

import { AppText } from './Text';

export interface InputProps extends TextInputProps {
  label: string;
  error?: string | null;
  hint?: string;
  containerStyle?: StyleProp<ViewStyle>;
  ref?: ComponentProps<typeof TextInput>['ref'];
}

export function Input({ label, error, hint, containerStyle, style, onFocus, onBlur, multiline, ref, ...rest }: InputProps) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.container, containerStyle]}>
      {/* L'etichetta è già quella del campo: gli screen reader non la leggono due volte. */}
      <AppText variant="caption" accessibilityElementsHidden importantForAccessibility="no">
        {label}
      </AppText>
      <TextInput
        ref={ref}
        accessibilityLabel={label}
        accessibilityHint={error ?? hint}
        placeholderTextColor={colors.ombra45}
        selectionColor={colors.corallo}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        style={[styles.field, multiline && styles.multiline, (focused || !!error) && styles.highlight, style]}
        {...rest}
      />
      {error ? (
        <AppText variant="small" color="coralloFondo" accessibilityRole="alert" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="small" color="ombra45">
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs },
  field: {
    fontFamily: type.body.fontFamily,
    fontSize: type.body.fontSize,
    color: colors.ombra,
    backgroundColor: colors.calcePuro,
    borderWidth: 1.5,
    borderColor: colors.ombra45,
    borderRadius: radius.window,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: touch.button,
  },
  multiline: { minHeight: 120 },
  highlight: { borderColor: colors.corallo },
});
