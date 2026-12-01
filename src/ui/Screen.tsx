// Base di ogni schermata: fondo calce, area sicura, scorrimento, tastiera e spazio sotto la
// barra a schede (nelle schede lo aggiunge da sé: nessun margine proprio in basso).
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, type ScrollViewProps, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { colors, spacing } from '@/theme';

import { useInTabs, useTabBarInset } from './tabbar/TabBarInset';

export interface ScreenProps {
  children?: ReactNode;
  /** Di solito <Header />: resta fermo sopra il contenuto che scorre. Le schede principali non ne hanno. */
  header?: ReactNode;
  scroll?: boolean;
  /** Nelle schede il bordo inferiore è tolto da sé. */
  edges?: Edge[];
  /** Senza margini laterali (foto a tutta larghezza, chat). */
  flush?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  scrollProps?: ScrollViewProps;
  /** 'none' solo per chi ha una lista propria e usa `useTabBarInset()` nel suo contenuto. */
  tabBarInset?: 'auto' | 'none';
  testID?: string;
}

export const TAB_EDGES: Edge[] = ['top', 'left', 'right'];

export function Screen({ children, header, scroll = false, edges = ['top', 'left', 'right', 'bottom'], flush = false, contentStyle, scrollProps, tabBarInset = 'auto', testID }: ScreenProps) {
  const inTabs = useInTabs();
  const inset = useTabBarInset();
  const reserved = tabBarInset === 'auto' ? inset : 0;
  // Ultimo nella lista: vince anche sul paddingBottom di contentStyle.
  const tabSpace = reserved > 0 ? { paddingBottom: reserved + spacing.md } : null;
  const content = [styles.content, !flush && styles.gutter, contentStyle];

  return (
    <SafeAreaView edges={inTabs ? edges.filter((edge) => edge !== 'bottom') : edges} style={styles.safe} testID={testID}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        {header}
        {scroll ? (
          <ScrollView
            testID="screen-scroll"
            keyboardShouldPersistTaps="handled"
            scrollIndicatorInsets={reserved > 0 ? { bottom: reserved } : undefined}
            {...scrollProps}
            contentContainerStyle={[...content, scrollProps?.contentContainerStyle, tabSpace]}
          >
            {children}
          </ScrollView>
        ) : (
          <View testID="screen-content" style={[styles.fill, ...content, tabSpace]}>
            {children}
          </View>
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
