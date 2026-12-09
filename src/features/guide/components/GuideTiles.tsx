// I sei pulsanti grandi della Guida di Palermo: ognuno è una tavola disegnata del suo mondo con la
// fascia del titolo sotto. Il tocco apre `/guida/<mondo>`. Si mette dove serve (la scheda
// «Palermo», `/guida`): da sola non ha titolo né margini, li decide chi la ospita.
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius, shadow, spacing } from '@/theme';
import { AppText, hubColumns, PressableScale } from '@/ui';

import { WorldArt } from '../art/WorldArt';
import { useGuideT } from '../useT';
import { GUIDE_WORLD_IDS, WORLD_STYLES, type GuideWorldId } from '../worlds';

const GAP = spacing.lg;

export interface GuideTilesProps {
  /** Quali mondi e in che ordine; predefinito: tutti e sei. */
  worlds?: readonly GuideWorldId[];
  /** Al tocco; senza, si apre la rotta del mondo. */
  onOpen?: (world: GuideWorldId) => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function GuideTiles({ worlds = GUIDE_WORLD_IDS, onOpen, style, testID = 'guide-tiles' }: GuideTilesProps) {
  const router = useRouter();
  const t = useGuideT('tiles');
  const window = useWindowDimensions();
  const [measured, setMeasured] = useState(0);

  // Il pulsante è alto e largo: due colonne, una sola con i caratteri molto grandi.
  const available = measured || window.width - spacing.gutter * 2;
  const columns = Math.min(2, hubColumns(available, window.fontScale, GAP));
  const width = Math.floor((available - GAP * (columns - 1)) / columns);

  return (
    <View testID={testID} style={[styles.grid, style]} onLayout={(event) => setMeasured(Math.floor(event.nativeEvent.layout.width))}>
      {worlds.map((id) => {
        const { accent, href } = WORLD_STYLES[id];
        const title = t(`${id}.title`);
        const subtitle = t(`${id}.subtitle`);
        return (
          <PressableScale
            key={id}
            testID={`guide-tile:${id}`}
            accessibilityRole="button"
            accessibilityLabel={`${title}. ${subtitle}`}
            onPress={() => (onOpen ? onOpen(id) : router.push(href))}
            scaleTo={0.97}
            style={[styles.tile, { width }]}
          >
            <View style={styles.clip}>
              <View style={styles.art}>
                <WorldArt world={id} />
              </View>
              <View style={[styles.band, { backgroundColor: accent }]}>
                <AppText variant="cardTitle" color="calcePuro">
                  {title}
                </AppText>
                <AppText variant="small" color="calcePuro">
                  {subtitle}
                </AppText>
              </View>
            </View>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  // La cornice sta fuori (bordo e ombra del registro incorniciato), il ritaglio dentro.
  tile: { borderRadius: radius.window, borderWidth: 1, borderColor: colors.ombra, backgroundColor: colors.calcePuro, ...shadow.sun },
  clip: { borderRadius: radius.window - 1, overflow: 'hidden' },
  art: { aspectRatio: 1.45 },
  band: { padding: spacing.md, gap: 2, minHeight: 84 },
});
