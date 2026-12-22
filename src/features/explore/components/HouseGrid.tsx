// Le case in colonne: schede compatte (foto, nome, prezzo «da»), 2 colonne e una sola con schermi
// stretti o caratteri grandi (misure in homeLayout.ts). Le usa la ricerca (scheda «Soggiorni» e `/search`).
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslations } from 'use-intl';

import type { PublicProperty } from '@/api';
import { radius, spacing } from '@/theme';
import { Skeleton } from '@/ui';

import { columnWidth, HOME_GAP, HOME_ROW_GAP, houseColumns } from '../homeLayout';
import { PropertyCard } from './PropertyCard';

// Le case che si vedono mentre carica: due file.
const SKELETONS = 4;

export interface HouseGridProps {
  properties: PublicProperty[];
  onDate: string;
  guests?: number;
  onOpen: (property: PublicProperty) => void;
  loading?: boolean;
  testID?: string;
}

export function HouseGrid({ properties, onDate, guests, onOpen, loading = false, testID = 'search-houses' }: HouseGridProps) {
  const dimensions = useWindowDimensions();
  const [measured, setMeasured] = useState(0);
  // Colonne dalla larghezza vera del contenitore (anche su un pannello del Fold).
  const available = measured || dimensions.width - spacing.gutter * 2;
  const columns = houseColumns(available, dimensions.fontScale, dimensions.width);
  const width = columnWidth(available, columns);

  return (
    <View testID={testID} style={styles.grid} onLayout={(event) => setMeasured(Math.floor(event.nativeEvent.layout.width))}>
      {loading ? <HouseSkeletons width={width} /> : null}
      {properties.map((property) => (
        <View key={property.id} testID={`house-tile:${property.id}`} style={{ width }}>
          <PropertyCard tile property={property} guests={guests} onDate={onDate} onPress={() => onOpen(property)} />
        </View>
      ))}
    </View>
  );
}

function HouseSkeletons({ width }: { width: number }) {
  const t = useTranslations('app.core.common' as never) as (key: string) => string;
  return (
    <>
      {Array.from({ length: SKELETONS }, (_, index) => (
        <View
          key={index}
          accessible={index === 0}
          accessibilityRole={index === 0 ? 'progressbar' : undefined}
          accessibilityLabel={index === 0 ? t('loading') : undefined}
          importantForAccessibility={index === 0 ? undefined : 'no-hide-descendants'}
          style={[styles.skeleton, { width }]}
        >
          <Skeleton aspectRatio={4 / 3} round={radius.soft} />
          <Skeleton width="70%" height={18} />
          <Skeleton width="45%" height={14} />
        </View>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: HOME_GAP, rowGap: HOME_ROW_GAP, marginTop: spacing.sm },
  skeleton: { gap: spacing.sm },
});
