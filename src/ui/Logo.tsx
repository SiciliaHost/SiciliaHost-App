// Fico d'India del logo, con o senza il nome.
import { Image, StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';

import { AppText } from './Text';

const SOURCE = require('../../assets/brand/logo-icon.png');
// Proporzioni del disegno (larghezza / altezza).
const RATIO = 1629 / 1898;

export function Logo({ size = 40, wordmark = false }: { size?: number; wordmark?: boolean }) {
  return (
    <View style={styles.row} accessible accessibilityRole="image" accessibilityLabel="SiciliaHost">
      <Image source={SOURCE} style={{ height: size, width: size * RATIO }} resizeMode="contain" />
      {wordmark ? <AppText variant="headline">SiciliaHost</AppText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
