// Casella di spunta: tutta la riga si tocca. Spuntata è Ombra, non corallo (è una scelta, non
// un invito).
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { colors, radius, spacing, touch } from '@/theme';
import { AppText, selectionHaptic } from '@/ui';

export interface CheckRowProps {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function CheckRow({ label, hint, checked, onChange }: CheckRowProps) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
      accessibilityHint={hint}
      onPress={() => {
        selectionHaptic();
        onChange(!checked);
      }}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={[styles.box, checked && styles.boxChecked]}>
        {checked ? (
          <Svg viewBox="0 0 24 24" width={18} height={18}>
            <Path d="M5 12.5 10 17.5 19 7" fill="none" stroke={colors.calce} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        ) : null}
      </View>
      <View style={styles.texts}>
        <AppText>{label}</AppText>
        {hint ? (
          <AppText variant="small" color="ombra70">
            {hint}
          </AppText>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start', minHeight: touch.min, paddingVertical: spacing.sm },
  pressed: { opacity: 0.7 },
  box: {
    width: 24,
    height: 24,
    borderRadius: radius.postcard,
    borderWidth: 1.5,
    borderColor: colors.ombra45,
    backgroundColor: colors.calcePuro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxChecked: { backgroundColor: colors.ombra, borderColor: colors.ombra },
  texts: { flex: 1 },
});
