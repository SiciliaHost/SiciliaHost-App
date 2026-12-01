// Le foto della casa: si sfogliano una a una; un tocco apre il visore a tutto schermo. Sopra le
// foto non si disegna nulla (DESIGN.md): il contatore sta sotto.
import { useState } from 'react';
import {
  FlatList,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { colors, radius, spacing, touch } from '@/theme';
import { AppText, Icon } from '@/ui';

import { useT } from '../i18n';

const pageOf = (event: NativeSyntheticEvent<NativeScrollEvent>, width: number) => Math.round(event.nativeEvent.contentOffset.x / width);

export function Gallery({ photos, title }: { photos: string[]; title: string }) {
  const window = useWindowDimensions();
  const t = useT('propertyPage.gallery');
  const a = useT('app.explore.house');
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const [viewerAt, setViewerAt] = useState<number | null>(null);
  const pageWidth = width || window.width - spacing.gutter * 2;

  if (photos.length === 0) return <View style={styles.photo} accessibilityLabel={title} />;

  return (
    <View style={styles.root} onLayout={(event) => setWidth(Math.floor(event.nativeEvent.layout.width))}>
      <FlatList
        key={pageWidth}
        testID="gallery"
        data={photos}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(photo, i) => `${i}:${photo}`}
        getItemLayout={(_, i) => ({ length: pageWidth, offset: pageWidth * i, index: i })}
        onMomentumScrollEnd={(event) => setIndex(pageOf(event, pageWidth))}
        style={styles.strip}
        renderItem={({ item, index: i }) => (
          <Pressable accessibilityRole="imagebutton" accessibilityLabel={`${title}, ${t('open', { n: i + 1 })}`} onPress={() => setViewerAt(i)}>
            <Image source={{ uri: item }} style={[styles.photo, { width: pageWidth }]} accessibilityIgnoresInvertColors />
          </Pressable>
        )}
      />
      {photos.length > 1 ? (
        <AppText variant="caption" color="ombra45" align="center" accessibilityLabel={a('photoCount', { current: index + 1, total: photos.length })}>
          {`${index + 1} / ${photos.length}`}
        </AppText>
      ) : null}
      {viewerAt !== null ? <PhotoViewer photos={photos} title={title} start={viewerAt} onClose={() => setViewerAt(null)} /> : null}
    </View>
  );
}

function PhotoViewer({ photos, title, start, onClose }: { photos: string[]; title: string; start: number; onClose: () => void }) {
  const { width, height } = useWindowDimensions();
  const t = useT('propertyPage');
  const a = useT('app.explore.house');
  const [index, setIndex] = useState(start);
  return (
    <Modal visible animationType="fade" onRequestClose={onClose} supportedOrientations={['portrait', 'landscape']}>
      <SafeAreaProvider>
        <SafeAreaView style={styles.viewer} testID="photo-viewer">
          <View style={styles.viewerHeader}>
            <AppText variant="bodyStrong" color="calce" accessibilityLabel={a('photoCount', { current: index + 1, total: photos.length })}>
              {`${index + 1} / ${photos.length}`}
            </AppText>
            <Pressable accessibilityRole="button" accessibilityLabel={t('close')} onPress={onClose} style={styles.close}>
              <Icon name="close" color={colors.calce} />
            </Pressable>
          </View>
          <FlatList
            data={photos}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            initialScrollIndex={start}
            keyExtractor={(photo, i) => `${i}:${photo}`}
            getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
            onMomentumScrollEnd={(event) => setIndex(pageOf(event, width))}
            renderItem={({ item, index: i }) => (
              <Image
                source={{ uri: item }}
                resizeMode="contain"
                accessibilityLabel={`${title}, ${a('photoCount', { current: i + 1, total: photos.length })}`}
                style={{ width, height: height * 0.75, alignSelf: 'center' }}
              />
            )}
          />
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.sm },
  strip: { borderRadius: radius.soft },
  photo: { width: '100%', aspectRatio: 4 / 3, backgroundColor: colors.ombra12 },
  viewer: { flex: 1, backgroundColor: colors.ombra },
  viewerHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: spacing.gutter, paddingRight: spacing.sm },
  close: { width: touch.min, height: touch.min, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
});
