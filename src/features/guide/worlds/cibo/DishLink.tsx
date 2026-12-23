// Il nome di un piatto, ovunque compaia: porta alla sua scheda (come `PlaceLink` per i luoghi).
// Dentro la scheda dello stesso piatto è un titolo. È un blocco: non va in mezzo a una frase.
import { useRouter } from 'expo-router';
import { createContext, useContext } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { colors, touch, type TextVariant } from '@/theme';
import { AppText } from '@/ui';

import { DISH_BY_ID } from './data';

export const CurrentDish = createContext<string | null>(null);

export const dishHref = (id: string) => ({ pathname: '/guida/piatto/[id]', params: { id } }) as const;

export function DishLink({ id, variant = 'body', testID }: { id: string; variant?: TextVariant; testID?: string }) {
  const router = useRouter();
  const current = useContext(CurrentDish);
  const name = DISH_BY_ID[id]?.name;
  if (!name) return null;

  if (id === current) {
    return (
      <AppText variant={variant} testID={testID} accessibilityRole="header">
        {name}
      </AppText>
    );
  }
  return (
    <Pressable testID={testID} accessibilityRole="link" accessibilityLabel={name} onPress={() => router.push(dishHref(id))} style={({ pressed }) => [styles.link, pressed && styles.pressed]}>
      <AppText variant={variant} style={styles.text}>
        {name}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: { alignSelf: 'flex-start', flexShrink: 1, minHeight: touch.min, minWidth: touch.min, justifyContent: 'center' },
  text: { textDecorationLine: 'underline', textDecorationColor: colors.sole },
  pressed: { opacity: 0.6 },
});
