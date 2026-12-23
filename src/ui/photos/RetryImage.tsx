// Una foto che se non arriva lascia un segnaposto neutro e riprova da sola (la stessa regola di
// `PlacePhoto` della Guida). Chi la usa le dà `key={uri}`: l'errore è di un indirizzo.
import { useEffect, useState } from 'react';
import { Image, StyleSheet, View, type ImageResizeMode, type ImageStyle, type ImageURISource, type StyleProp, type ViewStyle } from 'react-native';

import { colors } from '@/theme';

import { Icon } from '../Icon';
import { useGalleryT } from './useGalleryT';

export const IMAGE_RETRY_MS = 4_000;
export const IMAGE_MAX_RETRIES = 2;

export interface RetryImageProps {
  source: ImageURISource;
  /** Il nome di ciò che è fotografato, per il segnaposto. */
  name: string;
  /** Misure, valide per la foto e per il segnaposto. */
  style: StyleProp<ImageStyle>;
  resizeMode?: ImageResizeMode;
  accessibilityLabel?: string;
  /** Sul fondo scuro del visore. */
  dark?: boolean;
}

export function RetryImage({ source, name, style, resizeMode = 'cover', accessibilityLabel, dark = false }: RetryImageProps) {
  const t = useGalleryT();
  const [{ count, waiting }, setFailure] = useState({ count: 0, waiting: false });
  const canRetry = waiting && count <= IMAGE_MAX_RETRIES;

  useEffect(() => {
    if (!canRetry) return;
    const timer = setTimeout(() => setFailure((last) => ({ ...last, waiting: false })), IMAGE_RETRY_MS);
    return () => clearTimeout(timer);
  }, [canRetry]);

  if (waiting) {
    return (
      <View testID="photo-placeholder" accessible accessibilityLabel={t('missing', { name })} style={[style as StyleProp<ViewStyle>, styles.placeholder]}>
        <Icon name="photos" size={36} color={dark ? colors.calce : colors.ombra45} />
      </View>
    );
  }
  return (
    <Image
      source={source}
      resizeMode={resizeMode}
      accessibilityLabel={accessibilityLabel}
      accessibilityIgnoresInvertColors
      onError={() => setFailure({ count: count + 1, waiting: true })}
      style={style}
    />
  );
}

const styles = StyleSheet.create({ placeholder: { alignItems: 'center', justifyContent: 'center' } });
