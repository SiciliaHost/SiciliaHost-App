// Base di ogni schermata: fondo calce, area sicura, scorrimento e tastiera.
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, type ScrollViewProps, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { colors, spacing } from '@/theme';

export interface ScreenProps {
  children: ReactNode;
  /** Di solito <Header />: resta fermo sopra il contenuto che scorre. */
  header?: ReactNode;
  scroll?: boolean;
  /** Nelle schede il fondo è della barra: edges={['top', 'left', 'right']}. */
  edges?: Edge[];
  /** Senza margini laterali (foto a tutta larghezza, chat). */
  flush?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  scrollProps?: ScrollViewProps;
  testID?: string;
}

export const TAB_EDGES: Edge[] = ['top', 'left', 'right'];

export function Screen({ children, header, scroll = false, edges = ['top', 'left', 'right', 'bottom'], flush = false, contentStyle, scrollProps, testID }: ScreenProps) {
  const content = [styles.content, !flush && styles.gutter, contentStyle];
  return (
    <SafeAreaView edges={edges} style={styles.safe} testID={testID}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        {header}
        {scroll ? (
          <ScrollView keyboardShouldPersistTaps="handled" {...scrollProps} contentContainerStyle={[...content, scrollProps?.contentContainerStyle]}>
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.fill, ...content]}>{children}</View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.calce },
  fill: { flex: 1 },
  content: { gap: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xl },
  gutter: { paddingHorizontal: spacing.gutter },
});
