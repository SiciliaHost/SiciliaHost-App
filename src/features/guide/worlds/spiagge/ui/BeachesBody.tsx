// Corpo della sezione «Spiagge»: filtri (in un foglio) e schede. Il guscio (titolo, sfondo) lo mette la rotta.
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';
import { ActiveFilters, AppText, Chip, EmptyState, FilterGroup, FiltersButton, FiltersSheet, type ActiveFilter } from '@/ui';

import { useGuideT } from '../../../useT';

import type { BeachGround } from '../data';
import { NO_FILTERS, listBeaches, toggleGround, type BeachFilters, type TransitFilter } from '../logic';

import { BeachCard } from './BeachCard';

const GROUNDS: readonly BeachGround[] = ['sabbia', 'ciottoli', 'scogli'];
const TRANSITS: readonly Exclude<TransitFilter, 'any'>[] = ['train', 'bus', 'carOnly'];

export interface BeachesBodyProps {
  /** Scheda da aprire subito (arriva dalla gita che la cita). */
  openId?: string;
  now?: Date;
}

export function BeachesBody({ openId, now }: BeachesBodyProps) {
  const t = useGuideT('worlds.spiagge');
  const [filters, setFilters] = useState<BeachFilters>(NO_FILTERS);
  const views = useMemo(() => listBeaches(filters), [filters]);

  const [sheetOpen, setSheetOpen] = useState(false);

  const toggleReserve = () => setFilters((f) => ({ ...f, reserveOnly: !f.reserveOnly }));
  const flipGround = (ground: BeachGround) => setFilters((f) => toggleGround(f, ground));
  const toggleTransit = (mode: TransitFilter) => setFilters((f) => ({ ...f, transit: f.transit === mode ? 'any' : mode }));
  const reset = () => setFilters(NO_FILTERS);

  const activeFilters: ActiveFilter[] = [
    ...filters.grounds.map((g) => ({ id: `g:${g}`, label: t(`filters.${g}`), onRemove: () => flipGround(g) })),
    ...(filters.transit !== 'any' ? [{ id: 'transit', label: t(`filters.${filters.transit}`), onRemove: () => toggleTransit(filters.transit) }] : []),
    ...(filters.reserveOnly ? [{ id: 'reserve', label: t('filters.reserve'), onRemove: toggleReserve }] : []),
  ];

  return (
    <View style={styles.root} testID="guide-spiagge">
      <FiltersButton testID="beaches-filters" count={activeFilters.length} onPress={() => setSheetOpen(true)} />
      <ActiveFilters items={activeFilters} onReset={reset} testID="beaches-active-filters" />
      <AppText variant="small" color="ombra70" accessibilityLiveRegion="polite">
        {t('list.count', { count: views.length })}
      </AppText>
      {views.length === 0 ? (
        <EmptyState title={t('list.empty')} body={t('list.emptyHint')} actionLabel={t('filters.reset')} onAction={reset} />
      ) : (
        views.map((view) => (
          <BeachCard key={view.beach.id} beach={view.beach} straightKm={view.straightKm} fullDay={view.fullDay} initiallyOpen={view.beach.id === openId} now={now} />
        ))
      )}

      {sheetOpen ? (
        <FiltersSheet
          testID="beaches-sheet"
          count={activeFilters.length}
          resultLabel={t('list.show', { count: views.length })}
          onReset={reset}
          onClose={() => setSheetOpen(false)}
        >
          <FilterGroup title={t('filters.groundTitle')}>
            {GROUNDS.map((g) => (
              <Chip key={g} label={t(`filters.${g}`)} selected={filters.grounds.includes(g)} onPress={() => flipGround(g)} />
            ))}
          </FilterGroup>
          <FilterGroup title={t('filters.transitTitle')}>
            {TRANSITS.map((m) => (
              <Chip key={m} label={t(`filters.${m}`)} selected={filters.transit === m} onPress={() => toggleTransit(m)} />
            ))}
          </FilterGroup>
          <FilterGroup title={t('filters.reserveTitle')}>
            <Chip label={t('filters.reserve')} selected={filters.reserveOnly} onPress={toggleReserve} />
          </FilterGroup>
        </FiltersSheet>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.lg },
});
