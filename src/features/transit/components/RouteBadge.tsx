// Il numero della linea nel suo colore (quello del feed AMAT); il testo sopra è calce puro o
// ombra, a seconda di quale si legge meglio (≥ 4,5:1 lo garantisce `textOn`).
import { StyleSheet, View } from 'react-native';

import { radius, spacing, type } from '@/theme';
import { AppText, Icon } from '@/ui';

import { lineColor, textOn } from '../logic';

export function RouteBadge({ label, color, train = false }: { label: string; color?: string; train?: boolean }) {
  const background = lineColor(color);
  return (
    <View style={[styles.badge, { backgroundColor: background }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {train ? <Icon name="train" size={18} color={textOn(background)} /> : null}
      <AppText variant="cardTitle" style={[styles.text, { color: textOn(background) }]} numberOfLines={1}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { minWidth: 52, minHeight: 40, paddingHorizontal: spacing.md, borderRadius: radius.window, alignItems: 'center', justifyContent: 'center', gap: 2 },
  text: { fontFamily: type.cardTitle.fontFamily, textAlign: 'center' },
});
