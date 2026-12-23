// Un gruppo di scelte nel foglio dei filtri: titolo e le pillole, che vanno a capo.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';

import { AppText } from '../Text';

export interface FilterGroupProps {
  title: string;
  children: ReactNode;
}

export function FilterGroup({ title, children }: FilterGroupProps) {
  return (
    <View style={styles.group}>
      <AppText variant="bodyStrong" accessibilityRole="header">
        {title}
      </AppText>
      <View style={styles.choices}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.md },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
