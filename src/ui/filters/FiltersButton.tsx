// Il pulsante che apre il foglio dei filtri. Con dei filtri attivi si accende in Ombra: è uno stato,
// non un invito (mai corallo).
import { StyleSheet } from 'react-native';

import { colors, radius, spacing, touch } from '@/theme';

import { PressableScale } from '../PressableScale';
import { AppText } from '../Text';
import { useFiltersT } from './useFiltersT';

export interface FiltersButtonProps {
  /** Quanti filtri sono attivi. */
  count: number;
  onPress: () => void;
  testID?: string;
}

export function FiltersButton({ count, onPress, testID }: FiltersButtonProps) {
  const t = useFiltersT();
  const active = count > 0;
  const label = active ? t('titleCount', { count }) : t('title');
  return (
    <PressableScale
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[styles.button, active && styles.active]}
    >
      <AppText variant="bodyStrong" color={active ? 'calce' : 'ombra'}>
        {label}
      </AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: {
    alignSelf: 'flex-start',
    minHeight: touch.min,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.ombra25,
    backgroundColor: colors.calcePuro,
  },
  active: { backgroundColor: colors.ombra, borderColor: colors.ombra },
});
