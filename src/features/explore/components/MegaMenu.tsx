// Il megamenù della home: due pulsanti grandi, Eventi e Cerca, con solo icona ed etichetta.
// Stessi riquadri del menu a riquadri della scheda casa e del Guest Hub (`HubTile`), senza anteprima.
// Portano alle schede omonime della barra (Cerca = la ricerca delle case, `/soggiorni`).
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { spacing } from '@/theme';
import { HubTile, type IconName } from '@/ui';

import { columnWidth, HOME_GAP, menuColumns } from '../homeLayout';
import { useT } from '../i18n';

const ENTRIES: { key: 'events' | 'search'; icon: IconName; href: '/eventi' | '/soggiorni' }[] = [
  { key: 'events', icon: 'events', href: '/eventi' },
  { key: 'search', icon: 'search', href: '/soggiorni' },
];

export function MegaMenu() {
  const router = useRouter();
  const t = useT('app.core.tabs');
  const window = useWindowDimensions();
  const [measured, setMeasured] = useState(0);
  const available = measured || window.width - spacing.gutter * 2;
  const columns = menuColumns(available, window.fontScale);
  const width = columnWidth(available, columns);

  return (
    <View testID="home-menu" style={styles.row} onLayout={(event) => setMeasured(Math.floor(event.nativeEvent.layout.width))}>
      {ENTRIES.map((entry) => (
        <HubTile
          key={entry.key}
          testID={`home-menu:${entry.key}`}
          title={t(entry.key)}
          icon={entry.icon}
          preview={{ lines: [] }}
          onPress={() => router.navigate(entry.href)}
          style={[styles.tile, { width }]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: HOME_GAP },
  // Più basso del riquadro dei menu lunghi: qui non c'è anteprima sotto il titolo.
  tile: { minHeight: 104 },
});
