// Un avviso in linea. Annunciato dai lettori di schermo quando compare.
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/theme';
import { AppText, Icon } from '@/ui';

import { announce } from '../format';

export function Notice({ text, tone = 'error' }: { text: string; tone?: 'error' | 'info' }) {
  const error = tone === 'error';
  useEffect(() => {
    if (error) announce(text);
  }, [error, text]);
  return (
    <View style={[styles.box, error ? styles.error : styles.info]}>
      <Icon name="info" size={20} color={error ? colors.coralloFondo : colors.ombra} />
      <AppText
        variant="small"
        color={error ? 'coralloFondo' : 'ombra'}
        style={styles.text}
        accessibilityRole={error ? 'alert' : undefined}
        accessibilityLiveRegion="polite"
      >
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', gap: spacing.sm, backgroundColor: colors.calcePuro, borderRadius: radius.window, borderWidth: 1, padding: spacing.md },
  error: { borderColor: colors.coralloFondo },
  info: { borderColor: colors.ombra25 },
  text: { flex: 1 },
});
