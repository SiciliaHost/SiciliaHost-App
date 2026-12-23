// Il nome di un luogo, ovunque compaia: porta alla sua scheda. Resta testo semplice se il luogo non
// ha una scheda, o dentro la sua stessa scheda (`CurrentPlaceProvider`). È un blocco, non va messo
// in mezzo a una frase. Importa da `catalog/data`, mai da `catalog`: l'indice porta con sé le
// schermate, che usano questo file.
import { useRouter } from 'expo-router';
import { createContext, useContext, type ReactNode } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { colors, touch, type TextVariant } from '@/theme';
import { AppText } from '@/ui';

import { catalogPlace, placeHref } from '../catalog/data';

const CurrentPlace = createContext<string | null>(null);

export function CurrentPlaceProvider({ id, children }: { id: string; children: ReactNode }) {
  return <CurrentPlace.Provider value={id}>{children}</CurrentPlace.Provider>;
}

export interface PlaceLinkProps {
  id: string;
  /** Il testo; senza, il nome del catalogo. */
  children?: ReactNode;
  variant?: TextVariant;
  testID?: string;
  /** Il nome fa da titolo: quando non è un link resta un'intestazione per i lettori di schermo. */
  header?: boolean;
}

export function PlaceLink({ id, children, variant = 'body', testID, header }: PlaceLinkProps) {
  const router = useRouter();
  const current = useContext(CurrentPlace);
  const place = catalogPlace(id);
  const label = children ?? place?.name;
  if (!label) return null;

  if (!place || id === current) {
    return (
      <AppText variant={variant} testID={testID} accessibilityRole={header ? 'header' : undefined}>
        {label}
      </AppText>
    );
  }
  return (
    <Pressable
      testID={testID}
      accessibilityRole="link"
      accessibilityLabel={typeof label === 'string' ? label : place.name}
      onPress={() => router.push(placeHref(id))}
      style={({ pressed }) => [styles.link, pressed && styles.pressed]}
    >
      <AppText variant={variant} style={styles.text}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: { alignSelf: 'flex-start', flexShrink: 1, minHeight: touch.min, minWidth: touch.min, justifyContent: 'center' },
  text: { textDecorationLine: 'underline', textDecorationColor: colors.sole },
  pressed: { opacity: 0.6 },
});
