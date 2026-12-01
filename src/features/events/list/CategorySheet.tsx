// Il foglio delle categorie: una scelta sola, vale subito e chiude. Solo le categorie che hanno
// almeno un evento da mostrare (una vuota non porterebbe a niente), ognuna con quanti ne ha.
import { Pressable, StyleSheet, View } from 'react-native';

import { Sheet } from '@/features/explore/components/Sheet';
import type { EventGenre } from '@/site/types';
import { colors, spacing, touch } from '@/theme';
import { AppText, Icon, selectionHaptic } from '@/ui';

import { useT } from '../useT';

export interface CategorySheetProps {
  genres: { genre: EventGenre; count: number }[];
  value: EventGenre | null;
  onSelect: (genre: EventGenre | null) => void;
  onClose: () => void;
}

export function CategorySheet({ genres, value, onSelect, onClose }: CategorySheetProps) {
  const t = useT('events');
  const a = useT('app.events.list');
  const total = genres.reduce((sum, entry) => sum + entry.count, 0);

  const row = (key: string, label: string, count: number | null, selected: boolean, onPress: () => void) => (
    <Pressable
      key={key}
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ selected, checked: selected }}
      onPress={() => {
        selectionHaptic();
        onPress();
      }}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <AppText variant="body" style={styles.label}>
        {label}
      </AppText>
      {count !== null ? (
        <AppText variant="small" color="ombra70">
          {count}
        </AppText>
      ) : null}
      <View style={styles.check}>{selected ? <Icon name="check" size={22} /> : null}</View>
    </Pressable>
  );

  return (
    <Sheet testID="category-sheet" title={a('category')} onClose={onClose}>
      <View accessibilityRole="radiogroup" accessibilityLabel={a('category')}>
        {row('all', a('allCategories'), total, value === null, () => onSelect(null))}
        {genres.map(({ genre, count }) => row(genre, t(`genres.${genre}`), count, value === genre, () => onSelect(genre)))}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: touch.min + spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.ombra12,
  },
  pressed: { backgroundColor: colors.ombra12 },
  label: { flex: 1 },
  check: { width: 24, alignItems: 'center' },
});
