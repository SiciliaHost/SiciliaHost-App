// La foto di un luogo (Wikimedia Commons, licenza libera verificata) e il suo credito.
// Miniatura nelle schede, versione grande nella pagina del luogo. Si carica con la cache del
// sistema; se manca o la rete cade, resta un riquadro neutro con l'icona (mai uno spazio vuoto).
// Il credito sta SOTTO la foto, mai sopra: autore, licenza (con link) e pagina del file su Commons.
import { useEffect, useState } from 'react';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius, spacing } from '@/theme';
import { AppText, Button, Icon } from '@/ui';

import { useGuideActions } from '../useGuideActions';
import { useGuideT } from '../useT';

import { photoSource } from './photoSource';
import type { PlacePhoto } from './types';

/** Una caduta di rete di un attimo non deve lasciare il riquadro vuoto: si riprova da soli. */
export const PHOTO_RETRY_MS = 4_000;
export const PHOTO_MAX_RETRIES = 2;

export type PhotoSize = 'thumb' | 'hero';

export interface PlacePhotoViewProps {
  photo: PlacePhoto | null;
  /** Il nome del luogo, per i lettori di schermo. */
  name: string;
  size: PhotoSize;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function PlacePhotoView({ photo, name, size, style, testID }: PlacePhotoViewProps) {
  const t = useGuideT('catalog');
  const uri = photo ? (size === 'thumb' ? photo.thumbUrl : photo.url) : null;
  // L'errore è di un indirizzo: se la foto cambia si riparte da capo.
  const [failure, setFailure] = useState<{ uri: string; count: number; waiting: boolean } | null>(null);
  const current = failure && failure.uri === uri ? failure : null;
  const failed = current?.waiting ?? false;
  const canRetry = failed && (current?.count ?? 0) <= PHOTO_MAX_RETRIES;

  useEffect(() => {
    if (!canRetry) return;
    const timer = setTimeout(() => setFailure((last) => (last ? { ...last, waiting: false } : last)), PHOTO_RETRY_MS);
    return () => clearTimeout(timer);
  }, [canRetry]);

  const shape = size === 'thumb' ? styles.thumb : styles.hero;
  if (!uri || failed) {
    return (
      <View style={[styles.frame, shape, styles.placeholder, style]} testID={testID ? `${testID}-placeholder` : undefined} accessible accessibilityLabel={t('photo.missing', { name })}>
        <Icon name="photos" size={size === 'thumb' ? 24 : 36} color={colors.ombra45} />
      </View>
    );
  }
  return (
    <View style={[styles.frame, shape, style]}>
      <Image
        testID={testID}
        source={photoSource(uri)}
        accessibilityIgnoresInvertColors
        accessible
        accessibilityRole="image"
        accessibilityLabel={t('photo.alt', { name })}
        resizeMode="cover"
        onError={() => setFailure({ uri, count: (current?.count ?? 0) + 1, waiting: true })}
        style={styles.image}
      />
    </View>
  );
}

/** «Foto di … · CC BY-SA 4.0 · Wikimedia Commons»: licenza e pagina del file sono link. */
export function PhotoCredit({ photo, testID }: { photo: PlacePhoto; testID?: string }) {
  const t = useGuideT('catalog');
  const { openLink } = useGuideActions();
  return (
    <View style={styles.credit} testID={testID}>
      <AppText variant="caption" color="ombra70" testID={testID ? `${testID}-author` : undefined}>
        {t('photo.by', { author: photo.author })}
      </AppText>
      <View style={styles.links}>
        <Button variant="link" label={photo.license} accessibilityHint={t('photo.licenseHint')} onPress={() => openLink(photo.licenseUrl)} testID={testID ? `${testID}-license` : undefined} />
        <Button variant="link" label={t('photo.commons')} accessibilityHint={t('photo.commonsHint')} onPress={() => openLink(photo.sourceUrl)} testID={testID ? `${testID}-source` : undefined} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden', backgroundColor: colors.calce, borderWidth: 1, borderColor: colors.ombra12 },
  thumb: { width: 84, height: 84, borderRadius: radius.window },
  hero: { width: '100%', aspectRatio: 3 / 2, borderRadius: radius.soft },
  placeholder: { alignItems: 'center', justifyContent: 'center' },
  image: { width: '100%', height: '100%' },
  credit: { gap: 0, marginTop: spacing.xs },
  links: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: spacing.sm },
});
