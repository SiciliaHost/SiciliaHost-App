// Corpo della sezione «Gite in un giorno»: filtri (in un foglio), gite, giornate già pensate.
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';
import { ActiveFilters, AppText, Chip, EmptyState, FilterGroup, FiltersButton, FiltersSheet, type ActiveFilter } from '@/ui';

import { useGuideT } from '../../../useT';
import type { TripTheme } from '../data';
import { listTrips, resolveItineraries, type TripFilter } from '../logic';

import { ItineraryCard } from './ItineraryCard';
import { TripCard } from './TripCard';

const COMMITMENTS = ['half', 'full'] as const;
const THEMES: readonly TripTheme[] = ['storia', 'mare', 'natura', 'ville', 'borghi', 'archeologia'];

export interface TripsBodyProps {
  onOpenBeach?: (beachId: string) => void;
  now?: Date;
}

export function TripsBody({ onOpenBeach, now }: TripsBodyProps) {
  const t = useGuideT('worlds.gite');
  const [filter, setFilter] = useState<TripFilter>({});
  const views = useMemo(() => listTrips(filter), [filter]);
  const itineraries = useMemo(() => resolveItineraries(), []);
  const [sheetOpen, setSheetOpen] = useState(false);

  // Un secondo tocco sulla stessa scelta la spegne.
  const toggleCommitment = (value: (typeof COMMITMENTS)[number]) => setFilter((f) => ({ ...f, commitment: f.commitment === value ? undefined : value }));
  const toggleTheme = (value: TripTheme) => setFilter((f) => ({ ...f, theme: f.theme === value ? undefined : value }));
  const reset = () => setFilter({});

  const { commitment, theme } = filter;
  const activeFilters: ActiveFilter[] = [
    ...(commitment ? [{ id: 'commitment', label: t(`filters.${commitment}`), onRemove: () => toggleCommitment(commitment) }] : []),
    ...(theme ? [{ id: 'theme', label: t(`filters.themes.${theme}`), onRemove: () => toggleTheme(theme) }] : []),
  ];

  return (
    <View style={styles.root} testID="guide-gite">
      <FiltersButton testID="trips-filters" count={activeFilters.length} onPress={() => setSheetOpen(true)} />
      <ActiveFilters items={activeFilters} onReset={reset} testID="trips-active-filters" />
      <AppText variant="small" color="ombra70" accessibilityLiveRegion="polite">
        {t('list.count', { count: views.length })}
      </AppText>

      {views.length === 0 ? (
        <EmptyState title={t('list.empty')} body={t('list.emptyHint')} actionLabel={t('filters.reset')} onAction={reset} />
      ) : (
        views.map((view) => (
          <TripCard key={view.trip.id} trip={view.trip} straightKm={view.straightKm} onOpenBeach={onOpenBeach} now={now} />
        ))
      )}

      <View style={styles.section}>
        <AppText variant="headline" accessibilityRole="header">
          {t('itinerariesTitle')}
        </AppText>
        <AppText variant="small" color="ombra70">
          {t('itinerariesNote')}
        </AppText>
        {itineraries.map((itinerary) => (
          <ItineraryCard key={itinerary.id} itinerary={itinerary} />
        ))}
      </View>

      {sheetOpen ? (
        <FiltersSheet
          testID="trips-sheet"
          count={activeFilters.length}
          resultLabel={t('list.show', { count: views.length })}
          onReset={reset}
          onClose={() => setSheetOpen(false)}
        >
          <FilterGroup title={t('filters.commitmentTitle')}>
            {COMMITMENTS.map((c) => (
              <Chip key={c} label={t(`filters.${c}`)} selected={filter.commitment === c} onPress={() => toggleCommitment(c)} />
            ))}
          </FilterGroup>
          <FilterGroup title={t('filters.themeTitle')}>
            {THEMES.map((value) => (
              <Chip key={value} label={t(`filters.themes.${value}`)} selected={filter.theme === value} onPress={() => toggleTheme(value)} />
            ))}
          </FilterGroup>
        </FiltersSheet>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.lg },
  section: { gap: spacing.md, marginTop: spacing.section },
});
