// Il credito di una foto: autore, licenza e pagina di origine. Sta sotto la foto, mai sopra. Solo gli
// indirizzi https diventano link; gli altri (o mancanti) restano testo.
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { colors, spacing, touch, type ColorName } from '@/theme';

import { AppText } from '../Text';
import type { PhotoCreditData } from './types';
import { useGalleryT } from './useGalleryT';

const isHttps = (url: string) => /^https:\/\//i.test(url);

/** Senza `onOpenLink` si apre con il sistema; se non riesce non succede nulla. */
export const openWithSystem = (url: string) => void Linking.openURL(url).catch(() => undefined);

export interface PhotoCreditProps {
  credit: PhotoCreditData;
  onOpenLink?: (url: string) => void;
  /** Sul fondo scuro del visore. */
  dark?: boolean;
  testID?: string;
}

export function PhotoCredit({ credit, onOpenLink = openWithSystem, dark = false, testID }: PhotoCreditProps) {
  const t = useGalleryT();
  const color: ColorName = dark ? 'calce' : 'ombra70';

  const link = (label: string, url: string, hint: string) =>
    isHttps(url) ? (
      <Pressable accessibilityRole="link" accessibilityLabel={label} accessibilityHint={hint} onPress={() => onOpenLink(url)} style={({ pressed }) => [styles.link, pressed && styles.pressed]}>
        <AppText variant="caption" color={color} style={styles.underline}>
          {label}
        </AppText>
      </Pressable>
    ) : null;

  return (
    <View testID={testID} style={styles.credit}>
      {credit.author ? (
        <AppText variant="caption" color={color}>
          {t('by', { author: credit.author })}
        </AppText>
      ) : null}
      {link(credit.license, credit.licenseUrl, t('licenseHint')) ?? (
        <AppText variant="caption" color={color}>
          {credit.license}
        </AppText>
      )}
      {link(t('source'), credit.sourceUrl, t('sourceHint'))}
    </View>
  );
}

const styles = StyleSheet.create({
  credit: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: spacing.md },
  link: { minHeight: touch.min, minWidth: touch.min, justifyContent: 'center' },
  underline: { textDecorationLine: 'underline', textDecorationColor: colors.sole },
  pressed: { opacity: 0.6 },
});
