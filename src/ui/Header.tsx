// Intestazione compatta del secondo livello (struttura di CompactTopBar dell'app host): una sola
// riga con freccia indietro, titolo su al massimo due righe e azioni a destra. Le aree sicure le
// gestisce Screen. Le schede principali NON hanno intestazione.
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslations } from 'use-intl';

import { colors, radius, spacing, touch } from '@/theme';

import { Icon } from './Icon';
import { AppText } from './Text';

export interface HeaderProps {
  title?: string;
  /** false: senza freccia (per esempio il menu a riquadri aperto da una scheda). */
  back?: boolean;
  onBack?: () => void;
  /** Azioni a destra, sulla stessa riga. */
  right?: ReactNode;
}

export function Header({ title, back = true, onBack, right }: HeaderProps) {
  const router = useRouter();
  const t = useTranslations('app.core.common' as never) as (key: string) => string;
  const goBack = onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/')));
  return (
    <View style={[styles.row, !back && styles.noBack]}>
      {back ? (
        <Pressable accessibilityRole="button" accessibilityLabel={t('back')} onPress={goBack} style={({ pressed }) => [styles.back, pressed && styles.pressed]}>
          <Icon name="back" />
        </Pressable>
      ) : null}
      <View style={styles.titleBox}>
        {title ? (
          <AppText variant="cardTitle" accessibilityRole="header" numberOfLines={2} ellipsizeMode="tail">
            {title}
          </AppText>
        ) : null}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.sm, paddingVertical: 2, minHeight: touch.button },
  noBack: { paddingLeft: spacing.gutter },
  back: { width: touch.min, height: touch.min, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  pressed: { backgroundColor: colors.ombra12 },
  titleBox: { flex: 1 },
});
