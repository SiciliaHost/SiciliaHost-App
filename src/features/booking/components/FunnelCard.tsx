// Registro incorniciato del funnel (DESIGN.md): superficie bordata di Ombra con ombra netta e
// una testata Cielo a campo pieno con l'affermazione della pagina.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/theme';
import { AppText, Card } from '@/ui';

export function FunnelCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card framed style={styles.card}>
      <View style={styles.band}>
        <AppText variant="title" color="calcePuro" accessibilityRole="header">
          {title}
        </AppText>
      </View>
      <View style={styles.body}>{children}</View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: 0, gap: 0, overflow: 'hidden' },
  band: { backgroundColor: colors.cielo, paddingHorizontal: spacing.lg, paddingVertical: spacing.lg },
  body: { padding: spacing.lg, gap: spacing.md, borderBottomLeftRadius: radius.window, borderBottomRightRadius: radius.window },
});
