// Mondo «cibo»: i quattro mercati storici (con «di solito animato…» o, per Ballarò, l'orario
// ufficiale), un percorso a piedi e il glossario dei piatti da provare con le avvertenze delle
// fonti. Niente locali privati. Dati e fonti: `data.ts`.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/theme';
import { ActiveFilters, AppText, FilterGroup, FiltersButton, FiltersSheet, MapView, type ActiveFilter, type MapPin } from '@/ui';

import { GuideSection, GuideWorld } from '../../components/GuideWorld';
import { useGuideT } from '../../useT';
import { FilterChips } from '../musei/FilterChips';
import { useNow } from '../musei/useNow';

import { DishCard } from './DishCard';
import { DISH_BY_ID, MARKETS } from './data';
import { filterDishes, seasonalHighlight } from './logic';
import { MarketCard } from './MarketCard';
import { DISH_KINDS, type DishKind } from './types';
import { WalkSection } from './WalkSection';

export function CiboScreen({ now: fixedNow }: { now?: Date }) {
  const a = useGuideT('worlds.cibo');
  const now = useNow(60_000, fixedNow);
  const [kind, setKind] = useState<DishKind | 'all'>('all');
  const [sheetOpen, setSheetOpen] = useState(false);
  const highlight = seasonalHighlight(now);
  const pins: MapPin[] = MARKETS.map((market) => ({ id: market.id, lat: market.coordinates.lat, lng: market.coordinates.lng, label: market.name, accessibilityLabel: market.name }));
  const dishes = filterDishes(kind);
  const reset = () => setKind('all');
  const activeFilters: ActiveFilter[] = kind === 'all' ? [] : [{ id: 'kind', label: a(`dishes.filter.${kind}`), onRemove: reset }];

  return (
    <GuideWorld world="cibo" testID="route:guida/cibo">
      {highlight ? (
        <View style={styles.banner} testID="food-santa-lucia" accessible accessibilityLabel={`${a('dishes.santaLucia.title')}. ${highlight.daysLeft === 0 ? a('dishes.santaLucia.today') : a('dishes.santaLucia.soon', { days: highlight.daysLeft })}`}>
          <AppText variant="headline" accessibilityRole="header">
            {a('dishes.santaLucia.title')}
          </AppText>
          <AppText variant="small">{highlight.daysLeft === 0 ? a('dishes.santaLucia.today') : a('dishes.santaLucia.soon', { days: highlight.daysLeft })}</AppText>
          <AppText variant="small" color="ombra70">
            {highlight.dishes.map((id) => DISH_BY_ID[id].name).join(' · ')}
          </AppText>
        </View>
      ) : null}

      <GuideSection title={a('markets.title')} description={a('markets.description')} testID="food-section-markets">
        <MapView mode="pins" pins={pins} accessibilityLabel={a('markets.mapLabel')} />
        {MARKETS.map((market) => (
          <MarketCard key={market.id} market={market} now={now} />
        ))}
      </GuideSection>

      <GuideSection title={a('walk.title')} testID="food-section-walk">
        <WalkSection now={now} />
      </GuideSection>

      <GuideSection title={a('dishes.title')} description={a('dishes.description')} testID="food-section-dishes">
        <FiltersButton testID="food-filters" count={activeFilters.length} onPress={() => setSheetOpen(true)} />
        <ActiveFilters items={activeFilters} onReset={reset} testID="food-active-filters" />
        <AppText variant="small" color="ombra70" accessibilityLiveRegion="polite" testID="food-count">
          {a('dishes.count', { count: dishes.length })}
        </AppText>
        <AppText variant="small" color="ombra70" testID="food-disclaimer">
          {a('dishes.disclaimer')}
        </AppText>
        {dishes.map((dish) => (
          <DishCard key={dish.id} dish={dish} />
        ))}
      </GuideSection>

      {sheetOpen ? (
        <FiltersSheet
          testID="food-sheet"
          count={activeFilters.length}
          resultLabel={a('dishes.show', { count: dishes.length })}
          onReset={reset}
          onClose={() => setSheetOpen(false)}
        >
          <FilterGroup title={a('dishes.filterLabel')}>
            <FilterChips
              testID="food-filter"
              accessibilityLabel={a('dishes.filterLabel')}
              value={kind}
              onChange={setKind}
              options={(['all', ...DISH_KINDS] as const).map((id) => ({ id, label: a(`dishes.filter.${id}`) }))}
            />
          </FilterGroup>
        </FiltersSheet>
      ) : null}
    </GuideWorld>
  );
}

const styles = StyleSheet.create({
  banner: { gap: spacing.xs, padding: spacing.lg, borderRadius: radius.soft, backgroundColor: colors.soleVelo, borderWidth: 1, borderColor: colors.soleScuro },
});
