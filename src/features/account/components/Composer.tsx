// Il campo di risposta della chat: scrive e invia. «Invia» è l'unico invito della schermata.
import { StyleSheet, TextInput, View } from 'react-native';

import { MAX_TEXT } from '@/site/messaging';
import { colors, radius, spacing, touch, type } from '@/theme';
import { AppText, Button } from '@/ui';

import type { SendError } from '../chat';
import { useText } from '../useText';
import { Notice } from './parts';

export function Composer({
  draft,
  onChangeDraft,
  onSend,
  error,
}: {
  draft: string;
  onChangeDraft: (text: string) => void;
  onSend: () => void;
  error: SendError | null;
}) {
  const t = useText();
  return (
    <View style={styles.box}>
      <View style={styles.row}>
        <TextInput
          testID="chat-draft"
          accessibilityLabel={t('messages.draftLabel')}
          placeholder={t('messages.draftPlaceholder')}
          placeholderTextColor={colors.ombra45}
          selectionColor={colors.corallo}
          value={draft}
          onChangeText={onChangeDraft}
          maxLength={MAX_TEXT}
          multiline
          style={styles.field}
        />
        <Button label={t('messages.send')} onPress={onSend} disabled={draft.trim() === ''} />
      </View>
      <Notice text={error ? t(`messages.errors.${error}`) : null} />
      <AppText variant="small" color="ombra70">
        {t('app.account.messages.draftHint')}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: spacing.xs, padding: spacing.md, paddingHorizontal: spacing.gutter, backgroundColor: colors.calcePuro, borderTopWidth: 1, borderTopColor: colors.ombra12 },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  field: {
    flex: 1,
    minHeight: touch.button,
    maxHeight: 140,
    fontFamily: type.body.fontFamily,
    fontSize: type.body.fontSize,
    color: colors.ombra,
    backgroundColor: colors.calce,
    borderWidth: 1.5,
    borderColor: colors.ombra45,
    borderRadius: radius.window,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
});
