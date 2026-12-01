// Stati «vuoto» ed «errore con Riprova». Mai testo d'errore grezzo: l'errore diventa una chiave
// di messaggio (src/api/errors.ts).
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTranslations } from 'use-intl';

import { errorMessageKey, type ErrorMessageKey } from '@/api/errors';
import { spacing } from '@/theme';

import { Button } from './Button';
import { AppText } from './Text';

export interface EmptyStateProps {
  title: string;
  body?: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function EmptyState({ title, body, actionLabel, onAction, style }: EmptyStateProps) {
  return (
    <View style={[styles.container, style]}>
      <AppText variant="headline" align="center" accessibilityRole="header">
        {title}
      </AppText>
      {body ? (
        <AppText color="ombra70" align="center">
          {body}
        </AppText>
      ) : null}
      {actionLabel && onAction ? <Button label={actionLabel} variant="secondary" onPress={onAction} /> : null}
    </View>
  );
}

export interface ErrorStateProps {
  /** L'errore catturato (di una chiamata di src/api o qualunque altro). */
  error?: unknown;
  /** In alternativa, una chiave completa: «app.core.errors.network». */
  messageKey?: ErrorMessageKey;
  onRetry?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function ErrorState({ error, messageKey, onRetry, style }: ErrorStateProps) {
  const t = useTranslations() as unknown as (key: string) => string;
  return (
    <View style={[styles.container, style]} accessibilityLiveRegion="polite">
      <AppText variant="headline" align="center" accessibilityRole="header">
        {t('app.core.errorTitle')}
      </AppText>
      <AppText color="ombra70" align="center">
        {t(messageKey ?? errorMessageKey(error))}
      </AppText>
      {onRetry ? <Button label={t('app.core.common.retry')} variant="secondary" onPress={onRetry} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.section, paddingHorizontal: spacing.gutter },
});
