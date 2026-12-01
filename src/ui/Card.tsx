// Contenitore. Di norma il registro di navigazione (filetto leggero, ombra morbida); `framed` è
// il registro incorniciato di DESIGN.md (funnel, Guest Hub, eventi).
import { StyleSheet, View, type ViewProps } from 'react-native';

import { colors, radius, shadow, spacing } from '@/theme';

export interface CardProps extends ViewProps {
  framed?: boolean;
}

export function Card({ framed = false, style, ...rest }: CardProps) {
  return <View {...rest} style={[styles.base, framed ? styles.framed : styles.soft, style]} />;
}

const styles = StyleSheet.create({
  base: { backgroundColor: colors.calcePuro, borderWidth: 1, padding: spacing.lg, gap: spacing.sm },
  soft: { borderRadius: radius.soft, borderColor: colors.ombra12, ...shadow.soft },
  framed: { borderRadius: radius.window, borderColor: colors.ombra, ...shadow.sun },
});
