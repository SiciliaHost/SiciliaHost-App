// Il foglio di un compito a sé (ricerca, filtri): modale di sistema, con titolo, «Chiudi» e
// l'azione ferma in basso. Indietro di Android e trascinamento di iOS lo chiudono.
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useTranslations } from 'use-intl';

import { colors, radius, spacing, touch } from '@/theme';

import { Icon } from '../Icon';
import { AppText } from '../Text';

export interface SheetProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  testID?: string;
}

export function Sheet({ title, onClose, children, footer, testID }: SheetProps) {
  const t = useTranslations('app.core.common' as never) as unknown as (key: string) => string;
  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaProvider>
        <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={styles.safe} testID={testID}>
          <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
            <View style={styles.header}>
              <AppText variant="headline" accessibilityRole="header" style={styles.title}>
                {title}
              </AppText>
              <Pressable accessibilityRole="button" accessibilityLabel={t('close')} onPress={onClose} style={({ pressed }) => [styles.close, pressed && styles.pressed]}>
                <Icon name="close" />
              </Pressable>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body}>
              {children}
            </ScrollView>
            {footer ? <View style={styles.footer}>{footer}</View> : null}
          </KeyboardAvoidingView>
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.calce },
  fill: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingLeft: spacing.gutter, paddingRight: spacing.sm, paddingVertical: spacing.sm },
  title: { flex: 1 },
  close: { width: touch.min, height: touch.min, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  pressed: { backgroundColor: colors.ombra12 },
  body: { gap: spacing.xl, paddingHorizontal: spacing.gutter, paddingBottom: spacing.xl },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.gutter,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.ombra12,
    backgroundColor: colors.calcePuro,
  },
});
