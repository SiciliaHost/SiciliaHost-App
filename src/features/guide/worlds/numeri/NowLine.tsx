// Una riga «adesso» con un'icona e un colore: verde se è attivo, neutro altrimenti.
import { StyleSheet, View } from 'react-native';

import { colors, spacing } from '@/theme';
import { AppText, Icon } from '@/ui';

export function NowLine({ active, text, testID }: { active: boolean; text: string; testID?: string }) {
  return (
    <View style={styles.row} testID={testID} accessible accessibilityLabel={text}>
      <Icon name="clock" size={18} color={active ? colors.verde : colors.ombra70} />
      <AppText variant="small" color={active ? 'verde' : 'ombra70'} style={styles.text}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm }, text: { flexShrink: 1 } });
