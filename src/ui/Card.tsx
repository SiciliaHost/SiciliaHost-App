// Contenitore. Di norma il registro di navigazione (filetto leggero, ombra morbida); `framed` è
// il registro incorniciato di DESIGN.md (funnel, Guest Hub, eventi). Con `onPress` è toccabile:
// rientra con una molla e dà un'aptica leggera (serve accessibilityLabel).
import { StyleSheet, View, type ViewProps } from 'react-native';

import { colors, radius, shadow, spacing } from '@/theme';

import { PressableScale } from './PressableScale';

export interface CardProps extends ViewProps {
  framed?: boolean;
  onPress?: () => void;
}

export function Card({ framed = false, onPress, style, ...rest }: CardProps) {
  const surface = [styles.base, framed ? styles.framed : styles.soft, style];
  if (onPress) {
    return <PressableScale accessibilityRole="button" {...rest} onPress={onPress} scaleTo={0.98} style={surface} />;
  }
  return <View {...rest} style={surface} />;
}

const styles = StyleSheet.create({
  base: { backgroundColor: colors.calcePuro, borderWidth: 1, padding: spacing.lg, gap: spacing.sm },
  soft: { borderRadius: radius.soft, borderColor: colors.ombra12, ...shadow.soft },
  framed: { borderRadius: radius.window, borderColor: colors.ombra, ...shadow.sun },
});
