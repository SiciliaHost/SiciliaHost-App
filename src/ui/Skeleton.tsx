// Scheletri di caricamento. Il battito si ferma se il sistema chiede meno animazioni.
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import { useTranslations } from 'use-intl';

import { colors, radius, spacing } from '@/theme';

export interface SkeletonProps {
  width?: DimensionValue;
  height?: DimensionValue;
  aspectRatio?: number;
  round?: number;
  style?: StyleProp<ViewStyle>;
}

export function Skeleton({ width = '100%', height, aspectRatio, round = radius.window, style }: SkeletonProps) {
  const [opacity] = useState(() => new Animated.Value(1));

  useEffect(() => {
    let animation: Animated.CompositeAnimation | undefined;
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduce) => {
        if (reduce || cancelled) return;
        animation = Animated.loop(
          Animated.sequence([
            Animated.timing(opacity, { toValue: 0.45, duration: 700, useNativeDriver: true }),
            Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
          ])
        );
        animation.start();
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      animation?.stop();
    };
  }, [opacity]);

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ width, height: height ?? (aspectRatio ? undefined : 16), aspectRatio, borderRadius: round, backgroundColor: colors.ombra12, opacity }, style]}
    />
  );
}

/** Scheletro di un elenco di schede (foto 4:3 + due righe), annunciato come caricamento. */
export function LoadingState({ rows = 3, style }: { rows?: number; style?: StyleProp<ViewStyle> }) {
  const t = useTranslations('app.core.common' as never) as (key: string) => string;
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={t('loading')} style={[styles.list, style]}>
      {Array.from({ length: rows }, (_, index) => (
        <View key={index} style={styles.item}>
          <Skeleton aspectRatio={4 / 3} round={radius.soft} />
          <Skeleton width="70%" height={18} />
          <Skeleton width="45%" height={14} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.xl },
  item: { gap: spacing.sm },
});
