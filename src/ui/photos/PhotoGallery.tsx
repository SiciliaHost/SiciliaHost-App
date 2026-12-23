// La galleria: le foto si sfogliano una a una; un tocco apre il visore a tutto schermo. Sopra le foto
// non si disegna nulla (DESIGN.md): contatore e credito stanno sotto.
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { colors, radius, spacing } from '@/theme';

import { AppText } from '../Text';
import { pageOf } from './paging';
import { PhotoCredit } from './PhotoCredit';
import { PhotoViewer } from './PhotoViewer';
import { RetryImage } from './RetryImage';
import type { GalleryPhoto } from './types';
import { useGalleryT } from './useGalleryT';

export interface PhotoGalleryProps {
  photos: GalleryPhoto[];
  /** Di che cosa sono le foto, per i lettori di schermo. */
  name: string;
  /** Come aprire i link del credito (solo https). Senza, li apre il sistema. */
  onOpenLink?: (url: string) => void;
  testID?: string;
}

export function PhotoGallery({ photos, name, onOpenLink, testID }: PhotoGalleryProps) {
  const window = useWindowDimensions();
  const t = useGalleryT();
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const [viewerAt, setViewerAt] = useState<number | null>(null);
  const pageWidth = width || window.width - spacing.gutter * 2;

  if (photos.length === 0) return <View testID={testID} style={styles.photo} accessibilityLabel={name} />;

  const current = Math.min(index, photos.length - 1);
  const credit = photos[current].credit;

  return (
    <View testID={testID} style={styles.root} onLayout={(event) => setWidth(Math.floor(event.nativeEvent.layout.width))}>
      <FlatList
        // Cambiata la larghezza la striscia si rimonta sulla stessa foto: il credito resta il suo.
        key={pageWidth}
        testID="gallery"
        data={photos}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        initialScrollIndex={current}
        keyExtractor={(photo, i) => `${i}:${photo.source.uri}`}
        getItemLayout={(_, i) => ({ length: pageWidth, offset: pageWidth * i, index: i })}
        onMomentumScrollEnd={(event) => setIndex(pageOf(event, pageWidth))}
        style={styles.strip}
        renderItem={({ item, index: i }) => (
          <Pressable accessibilityRole="imagebutton" accessibilityLabel={`${name}, ${t('open', { n: i + 1 })}`} onPress={() => setViewerAt(i)}>
            <RetryImage key={item.source.uri} source={item.source} name={name} style={[styles.photo, { width: pageWidth }]} />
          </Pressable>
        )}
      />
      {photos.length > 1 ? (
        <AppText variant="caption" color="ombra45" align="center" accessibilityLabel={t('count', { current: current + 1, total: photos.length })}>
          {`${current + 1} / ${photos.length}`}
        </AppText>
      ) : null}
      {credit ? <PhotoCredit credit={credit} onOpenLink={onOpenLink} testID="gallery-credit" /> : null}
      {viewerAt !== null ? <PhotoViewer photos={photos} name={name} start={viewerAt} onClose={() => setViewerAt(null)} onOpenLink={onOpenLink} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.sm },
  strip: { borderRadius: radius.soft },
  photo: { width: '100%', aspectRatio: 4 / 3, backgroundColor: colors.ombra12 },
});
