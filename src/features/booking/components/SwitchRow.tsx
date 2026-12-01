// Interruttore di sistema con la sua etichetta (DESIGN.md: per interruttori e selettori si
// usano i controlli della piattaforma). Acceso è Ombra, non corallo: è una scelta, non un invito.
import { StyleSheet, Switch, View } from 'react-native';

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
    <View style={styles.row}>
      <View style={styles.texts}>
        <AppText>{label}</AppText>
        {hint ? (
          <AppText variant="small" color="ombra70">
            {hint}
          </AppText>
        ) : null}
      </View>
      <Switch
        accessibilityRole="switch"
        accessibilityLabel={label}
        accessibilityHint={hint}
        value={value}
        onValueChange={(next) => {
          selectionHaptic();
          onChange(next);
        }}
        trackColor={{ false: colors.ombra25, true: colors.ombra }}
        thumbColor={colors.calcePuro}
        ios_backgroundColor={colors.ombra25}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: touch.min },
  texts: { flex: 1 },
});
