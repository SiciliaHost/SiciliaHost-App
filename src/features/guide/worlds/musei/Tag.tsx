// Etichetta breve non toccabile: UNESCO, «gratuito oggi», avvertenze di un piatto.
import { StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/theme';
import { AppText } from '@/ui';

export type TagTone = 'plain' | 'good' | 'warn';

const BACKGROUND: Record<TagTone, string> = { plain: colors.calcePuro, good: colors.verdeVelo, warn: colors.soleVelo };
const BORDER: Record<TagTone, string> = { plain: colors.ombra25, good: colors.verde, warn: colors.soleScuro };

export function Tag({ label, tone = 'plain', testID }: { label: string; tone?: TagTone; testID?: string }) {
  return (
    <View style={[styles.tag, { backgroundColor: BACKGROUND[tone], borderColor: BORDER[tone] }]} testID={testID}>
      <AppText variant="caption" color="ombra" style={styles.text}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: { borderRadius: radius.pill, borderWidth: 1, paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  text: { flexShrink: 1 },
});
