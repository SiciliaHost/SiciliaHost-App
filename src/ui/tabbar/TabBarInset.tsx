// L'UNICO posto che decide quanto spazio lasciare sotto la barra a pillola. La barra galleggia
// sopra il contenuto: dice qui quanto è alta, e `Screen` riserva lo spazio da sé. Le schermate non
// aggiungono margini propri. Chi gestisce una lista tutta sua: <Screen tabBarInset="none"> e
// `useTabBarInset()` nel contentContainerStyle della lista.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Keyboard, Platform } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

/** Altezza della barra a riposo (voce 48 + bordi): vale finché non è stata misurata. */
export const TAB_BAR_HEIGHT = 58;
const MIN_BOTTOM = 12;
const BREATH = 8;

/** Distanza della barra dal bordo inferiore dello schermo. */
export function tabBarBottomOffset(safeBottom: number): number {
  return Math.max(safeBottom + 4, MIN_BOTTOM);
}

export function tabBarInset(barHeight: number, safeBottom: number): number {
  return barHeight + tabBarBottomOffset(safeBottom) + BREATH;
}

interface TabBarState {
  barHeight: number;
  setBarHeight(height: number): void;
  keyboardVisible: boolean;
}

const TabBarContext = createContext<TabBarState | null>(null);

export function useKeyboardVisible(): boolean {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    // iOS annuncia in anticipo, Android solo a cose fatte.
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () => setVisible(true));
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return visible;
}

/** Va attorno alle schede (src/app/(tabs)/_layout.tsx) e a nient'altro. */
export function TabBarInsetProvider({ children }: { children: ReactNode }) {
  const [barHeight, setHeight] = useState(TAB_BAR_HEIGHT);
  const keyboardVisible = useKeyboardVisible();
  const setBarHeight = useCallback((height: number) => setHeight(Math.round(height)), []);
  const value = useMemo(() => ({ barHeight, setBarHeight, keyboardVisible }), [barHeight, setBarHeight, keyboardVisible]);
  return <TabBarContext.Provider value={value}>{children}</TabBarContext.Provider>;
}

export function useTabBarState(): TabBarState | null {
  return useContext(TabBarContext);
}

export function useInTabs(): boolean {
  return useContext(TabBarContext) !== null;
}

/** Spazio da lasciare sotto il contenuto: 0 fuori dalle schede o con la tastiera aperta. */
export function useTabBarInset(): number {
  const state = useContext(TabBarContext);
  const safeBottom = useContext(SafeAreaInsetsContext)?.bottom ?? 0;
  if (!state || state.keyboardVisible) return 0;
  return tabBarInset(state.barHeight, safeBottom);
}
