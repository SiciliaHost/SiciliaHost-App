// Azione di una scheda: un cerchio con la sola icona (indicazioni, bus e tram, sito, chiama…).
// Il nome sta nell'etichetta accessibile; a pressione lunga lo si legge sotto la riga, in piccolo
// (`RoundActionRow` regge la riga e quel suggerimento). Il cerchio è di 48 pt, sopra il minimo di 44.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, radius, shadow, spacing, touch } from '@/theme';

import { Icon, type IconName } from './Icon';
import { PressableScale } from './PressableScale';
import { AppText } from './Text';

const HINT_MS = 2600;

const HintContext = createContext<((text: string) => void) | null>(null);

export interface RoundActionProps {
  icon: IconName;
  /** Nome dell'azione: etichetta accessibile e testo del suggerimento a pressione lunga. */
  label: string;
  /** Che cosa succede toccandolo: letto dai lettori di schermo. */
  hint?: string;
  onPress: () => void;
  testID?: string;
}

export function RoundAction({ icon, label, hint, onPress, testID }: RoundActionProps) {
  const showHint = useContext(HintContext);
  return (
    <PressableScale
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      onPress={onPress}
      onLongPress={() => showHint?.(label)}
      delayLongPress={350}
      style={styles.circle}
      pressedStyle={styles.pressed}
    >
      <Icon name={icon} size={22} />
    </PressableScale>
  );
}

export interface RoundActionRowProps {
  children: ReactNode;
  testID?: string;
}

/** Le azioni di una scheda sulla stessa riga; con caratteri molto grandi vanno a capo senza tagli. */
export function RoundActionRow({ children, testID }: RoundActionRowProps) {
  const [text, setText] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = useCallback((next: string) => {
    if (timer.current) clearTimeout(timer.current);
    setText(next);
    timer.current = setTimeout(() => setText(null), HINT_MS);
  }, []);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  const value = useMemo(() => show, [show]);

  return (
    <HintContext.Provider value={value}>
      <View style={styles.wrap}>
        <View style={styles.row} testID={testID}>
          {children}
        </View>
        {text ? (
          <AppText variant="caption" color="ombra70" accessibilityLiveRegion="polite" testID={testID ? `${testID}-hint` : undefined}>
            {text}
          </AppText>
        ) : null}
      </View>
    </HintContext.Provider>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  circle: {
    width: touch.button,
    height: touch.button,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.calcePuro,
    borderWidth: 1,
    borderColor: colors.ombra25,
    ...shadow.soft,
  },
  pressed: { backgroundColor: colors.calce },
});
