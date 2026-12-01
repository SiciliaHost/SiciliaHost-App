// Interruttore di sistema con la sua etichetta (DESIGN.md: per interruttori e selettori si
// usano i controlli della piattaforma). Tutta la riga si tocca ed è un solo elemento per i
// lettori di schermo. Acceso è Ombra, non corallo: è una scelta, non un invito.
import { Pressable, StyleSheet, Switch, View } from 'react-native';

import { colors, spacing, touch } from '@/theme';
import { AppText, selectionHaptic } from '@/ui';

export interface SwitchRowProps {
  label: string;
  hint?: string;
  value: boolean;
  onChange: (value: boolean) => void;
}

export function SwitchRow({ label, hint, value, onChange }: SwitchRowProps) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ checked: value }}
      onPress={() => {
        selectionHaptic();
        onChange(!value);
      }}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.texts}>
        <AppText>{label}</AppText>
        {hint ? (
          <AppText variant="small" color="ombra70">
            {hint}
          </AppText>
        ) : null}
      </View>
      {/* Solo il disegno: il tocco e la lettura sono della riga. */}
      <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants">
        <Switch
          value={value}
          trackColor={{ false: colors.ombra25, true: colors.ombra }}
          thumbColor={colors.calcePuro}
          ios_backgroundColor={colors.ombra25}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: touch.button, paddingVertical: spacing.xs },
  pressed: { opacity: 0.7 },
  texts: { flex: 1 },
});
