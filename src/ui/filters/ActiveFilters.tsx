// I filtri attivi, sotto il pulsante: pillole su una riga sola (scorre di lato, non riempie lo
// schermo). Un tocco toglie il filtro; in coda «Azzera».
import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { colors, radius, spacing, touch } from '@/theme';

import { Button } from '../Button';
import { selectionHaptic } from '../haptics';
import { Icon } from '../Icon';
import { AppText } from '../Text';
import { useFiltersT } from './useFiltersT';

export interface ActiveFilter {
  id: string;
  label: string;
  onRemove: () => void;
}

export interface ActiveFiltersProps {
  items: ActiveFilter[];
  onReset: () => void;
  testID?: string;
}

export function ActiveFilters({ items, onReset, testID }: ActiveFiltersProps) {
  const t = useFiltersT();
  if (items.length === 0) return null;
  return (
    <ScrollView testID={testID} horizontal showsHorizontalScrollIndicator={false} style={styles.row} contentContainerStyle={styles.content}>
      {items.map((item) => (
        <Pressable
          key={item.id}
          accessibilityRole="button"
          accessibilityLabel={t('remove', { label: item.label })}
          onPress={() => {
            selectionHaptic();
            item.onRemove();
          }}
          style={({ pressed }) => [styles.pill, pressed && styles.pressed]}
        >
          <AppText variant="small">{item.label}</AppText>
          <Icon name="close" size={16} color={colors.ombra70} />
        </Pressable>
      ))}
      <Button variant="link" label={t('reset')} onPress={onReset} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { flexGrow: 0 },
  content: { alignItems: 'center', gap: spacing.sm },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: touch.min,
    paddingLeft: spacing.lg,
    paddingRight: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.ombra25,
    backgroundColor: colors.calcePuro,
  },
  pressed: { backgroundColor: colors.ombra12 },
});
