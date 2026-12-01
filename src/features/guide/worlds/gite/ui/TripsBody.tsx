// Corpo della sezione «Gite in un giorno»: filtri rapidi, gite, giornate già pensate.
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';
import { AppText, Button, EmptyState } from '@/ui';

import { useGuideT } from '../../../useT';
import { ChipRow, type ChipOption } from '../../spiagge/ui/kit';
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
  const active = filter.theme !== undefined || filter.commitment !== undefined;

  const options: ChipOption[] = [
    ...COMMITMENTS.map((c) => ({ key: `c:${c}`, label: t(`filters.${c}`), selected: filter.commitment === c })),
    ...THEMES.map((theme) => ({ key: `t:${theme}`, label: t(`filters.themes.${theme}`), selected: filter.theme === theme })),
  ];

  const toggle = (key: string) => {
    if (key.startsWith('c:')) {
      const value = key.slice(2) as 'half' | 'full';
      setFilter((f) => ({ ...f, commitment: f.commitment === value ? undefined : value }));
    } else {
      const value = key.slice(2) as TripTheme;
      setFilter((f) => ({ ...f, theme: f.theme === value ? undefined : value }));
    }
  };

  return (
    <View style={styles.root} testID="guide-gite">
      <ChipRow title={t('filters.label')} options={options} onToggle={toggle} />
      <View style={styles.countRow}>
        <AppText variant="small" color="ombra70" accessibilityLiveRegion="polite">
          {t('list.count', { count: views.length })}
        </AppText>
        {active ? <Button variant="link" label={t('filters.reset')} onPress={() => setFilter({})} /> : null}
      </View>

      {views.length === 0 ? (
        <EmptyState title={t('list.empty')} body={t('list.emptyHint')} actionLabel={t('filters.reset')} onAction={() => setFilter({})} />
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
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.lg },
  countRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  section: { gap: spacing.md, marginTop: spacing.section },
});
