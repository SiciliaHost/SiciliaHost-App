// Il visore a tutto schermo: contatore e «Chiudi» in alto, le foto a pagine (con lo zoom), in basso il
// credito della foto che si sta guardando.
import { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useTranslations } from 'use-intl';

import { colors, radius, spacing, touch } from '@/theme';

import { Icon } from '../Icon';
import { AppText } from '../Text';
import { pageOf } from './paging';
import { PhotoCredit } from './PhotoCredit';
import type { GalleryPhoto } from './types';
import { useGalleryT } from './useGalleryT';
import { ZoomablePhoto } from './ZoomablePhoto';

export interface PhotoViewerProps {
  photos: GalleryPhoto[];
  name: string;
  start: number;
  onClose: () => void;
  onOpenLink?: (url: string) => void;
}

export function PhotoViewer({ photos, name, start, onClose, onOpenLink }: PhotoViewerProps) {
  const window = useWindowDimensions();
  const common = useTranslations('app.core.common' as never) as unknown as (key: string) => string;
  const t = useGalleryT();
  const [index, setIndex] = useState(start);
  const [areaHeight, setAreaHeight] = useState(0);
  const width = window.width;
  const height = areaHeight || window.height * 0.75;
  // Ruotato il telefono (larghezza nuova) le pagine si rimontano, senza zoom. L'altezza invece cambia
  // anche solo per un credito più lungo: le foto restano montate.
  const [zoomedAt, setZoomedAt] = useState<number | null>(null);
  const current = Math.min(index, photos.length - 1);
  const credit = photos[current]?.credit;
  const count = (n: number) => t('count', { current: n, total: photos.length });

  return (
    <Modal visible animationType="fade" onRequestClose={onClose} supportedOrientations={['portrait', 'landscape']}>
      <GestureHandlerRootView style={styles.fill}>
        <SafeAreaProvider>
          <SafeAreaView style={styles.viewer} testID="photo-viewer">
            <View style={styles.header}>
              {photos.length > 1 ? (
                <AppText variant="bodyStrong" color="calce" accessibilityLabel={count(current + 1)}>
                  {`${current + 1} / ${photos.length}`}
                </AppText>
              ) : (
                <View />
              )}
              <Pressable accessibilityRole="button" accessibilityLabel={common('close')} onPress={onClose} style={styles.close}>
                <Icon name="close" color={colors.calce} />
              </Pressable>
            </View>
            <View testID="photo-viewer-area" style={styles.fill} onLayout={(event) => setAreaHeight(Math.floor(event.nativeEvent.layout.height))}>
              <FlatList
                key={width}
                testID="photo-viewer-list"
                data={photos}
                extraData={height}
                horizontal
                pagingEnabled
                scrollEnabled={zoomedAt !== width}
                showsHorizontalScrollIndicator={false}
                initialScrollIndex={current}
                keyExtractor={(photo, i) => `${i}:${photo.source.uri}`}
                getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
                onMomentumScrollEnd={(event) => setIndex(pageOf(event, width))}
                renderItem={({ item, index: i }) => {
                  const source = item.fullSource ?? item.source;
                  return (
                    <ZoomablePhoto
                      key={source.uri}
                      source={source}
                      name={name}
                      accessibilityLabel={`${name}, ${count(i + 1)}`}
                      width={width}
                      height={height}
                      onZoomChange={(zoomed) => setZoomedAt(zoomed ? width : null)}
                    />
                  );
                }}
              />
            </View>
            {credit ? (
              <View style={styles.footer}>
                <PhotoCredit credit={credit} onOpenLink={onOpenLink} dark testID="photo-viewer-credit" />
              </View>
            ) : null}
          </SafeAreaView>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  viewer: { flex: 1, backgroundColor: colors.ombra },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: spacing.gutter, paddingRight: spacing.sm },
  close: { width: touch.min, height: touch.min, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  footer: { paddingHorizontal: spacing.gutter, paddingVertical: spacing.sm },
});
