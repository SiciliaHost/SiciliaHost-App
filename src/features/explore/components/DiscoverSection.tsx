// «Scopri Palermo» nella home: il posto della Guida di Palermo (sei pulsanti grandi, `GuideTiles`
// dell'area Guida). Qui c'è solo il titolo e il contenitore: i pulsanti non sono di questa area.
// Senza figli non disegna nulla (niente titolo orfano).
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { useT } from '../i18n';
import { SectionTitle } from './Controls';

export function DiscoverSection({ children }: { children?: ReactNode }) {
  const t = useT('app.explore.discover');
  if (!children) return null;
  return (
    <View testID="home-discover">
      <SectionTitle title={t('title')}>{children}</SectionTitle>
    </View>
  );
}
