// Il megamenù della home: quattro pulsanti grandi (Cerca, Eventi, Palermo, Profilo), ognuno una
// tavola disegnata (`MenuArt`) con la fascia del titolo sotto: la stessa costruzione dei pulsanti
// della Guida (`GuideTiles`), ma più bassa, perché i quattro stiano sopra la piega con la ricerca e
// lo slider. Portano alle schede omonime della barra (Cerca = la ricerca delle case, `/soggiorni`);
// sono le stesse etichette della barra, così la scorciatoia si riconosce.
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { colors, radius, shadow, spacing } from '@/theme';
import { AppText, PressableScale } from '@/ui';

import { columnWidth, HOME_GAP, menuColumns } from '../homeLayout';
import { useT } from '../i18n';
import { MENU_ART_FIELD, MenuArt, type MenuEntry } from './MenuArt';

const ENTRIES: { key: MenuEntry; href: '/soggiorni' | '/eventi' | '/guida' | '/profilo' }[] = [
  { key: 'search', href: '/soggiorni' },
  { key: 'events', href: '/eventi' },
  { key: 'guide', href: '/guida' },
  { key: 'profile', href: '/profilo' },
];

export function MegaMenu() {
  const router = useRouter();
  const t = useT('app.core.tabs');
  const window = useWindowDimensions();
  const [measured, setMeasured] = useState(0);
  const available = measured || window.width - spacing.gutter * 2;
  const columns = menuColumns(available, window.fontScale, window.width);
  const width = columnWidth(available, columns);

  return (
    <View testID="home-menu" style={styles.row} onLayout={(event) => setMeasured(Math.floor(event.nativeEvent.layout.width))}>
      {ENTRIES.map(({ key, href }) => {
        const title = t(key);
        return (
          <PressableScale
            key={key}
            testID={`home-menu:${key}`}
            accessibilityRole="button"
            accessibilityLabel={title}
            onPress={() => router.navigate(href)}
            scaleTo={0.97}
            style={[styles.tile, { width }]}
          >
            <View style={styles.clip}>
              <View style={styles.art}>
                <MenuArt entry={key} />
              </View>
              <View style={[styles.band, { backgroundColor: MENU_ART_FIELD[key].accent }]}>
                <AppText variant="cardTitle" color="calcePuro">
                  {title}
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
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: HOME_GAP },
  // La cornice sta fuori (bordo e ombra del registro incorniciato), il ritaglio dentro.
  tile: { borderRadius: radius.window, borderWidth: 1, borderColor: colors.ombra, backgroundColor: colors.calcePuro, ...shadow.sun },
  clip: { borderRadius: radius.window - 1, overflow: 'hidden' },
  // Più larga della tavola dei mondi (1,45): il pulsante resta basso.
  art: { aspectRatio: 1.9 },
  band: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, justifyContent: 'center' },
});
