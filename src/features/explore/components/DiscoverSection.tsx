// «Esplora Palermo» nella home: lo slider della Guida, gemello di quello degli eventi. Le stesse
// tavole disegnate dei sei mondi (`WorldArt`) con la fascia del titolo, in fila che scorre di lato;
// «Tutta la guida» porta alla scheda Palermo. Il tocco su una tavola apre il mondo (`/guida/<mondo>`).
import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { GUIDE_WORLD_IDS, useGuideT, WORLD_STYLES, WorldArt } from '@/features/guide';
import { colors, radius, shadow, spacing } from '@/theme';
import { AppText, Button, PressableScale } from '@/ui';

import { useT } from '../i18n';

const MAX_CARD_WIDTH = 240;
const CARD_SHARE = 0.62;

export function DiscoverSection() {
  const router = useRouter();
  const t = useT('app.explore.discover');
  const g = useGuideT('tiles');
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(MAX_CARD_WIDTH, Math.round(width * CARD_SHARE));

  return (
    <View testID="home-discover" style={styles.section}>
      <View style={styles.head}>
        <AppText variant="headline" accessibilityRole="header" style={styles.title}>
          {t('title')}
        </AppText>
        <Button variant="link" label={t('all')} onPress={() => router.navigate('/guida')} testID="home-discover-all" />
      </View>
      <ScrollView
        testID="home-discover-rail"
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={cardWidth + spacing.md}
        snapToAlignment="start"
        style={styles.rail}
        contentContainerStyle={styles.railContent}
      >
        {GUIDE_WORLD_IDS.map((id) => {
          const { accent, href } = WORLD_STYLES[id];
          const title = g(`${id}.title`);
          const subtitle = g(`${id}.subtitle`);
          return (
            <PressableScale
              key={id}
              testID={`home-discover:${id}`}
              accessibilityRole="button"
              accessibilityLabel={`${title}. ${subtitle}`}
              onPress={() => router.push(href)}
              scaleTo={0.97}
              style={[styles.card, { width: cardWidth }]}
            >
              <View style={styles.clip}>
                <View style={styles.art}>
                  <WorldArt world={id} />
                </View>
                <View style={[styles.band, { backgroundColor: accent }]}>
                  <AppText variant="cardTitle" color="calcePuro">
                    {title}
                  </AppText>
                </View>
              </View>
            </PressableScale>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  head: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: spacing.md },
  title: { flexShrink: 1 },
  // La fila scorre fino al bordo dello schermo, come quella degli eventi.
  rail: { marginHorizontal: -spacing.gutter, flexGrow: 0 },
  railContent: { gap: spacing.md, paddingHorizontal: spacing.gutter, paddingBottom: spacing.sm },
  card: { borderRadius: radius.window, borderWidth: 1, borderColor: colors.ombra, backgroundColor: colors.calcePuro, ...shadow.sun },
  clip: { borderRadius: radius.window - 1, overflow: 'hidden' },
  art: { aspectRatio: 1.45 },
  band: { padding: spacing.md, minHeight: 56, justifyContent: 'center' },
});
