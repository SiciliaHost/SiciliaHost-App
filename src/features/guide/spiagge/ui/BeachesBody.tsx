// Corpo della sezione «Spiagge»: filtri rapidi e schede. Il guscio (titolo, sfondo) lo mette la rotta.
import { useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslations } from 'use-intl';

import { spacing } from '@/theme';
import { AppText, Button, EmptyState } from '@/ui';

import type { BeachGround } from '../data';
import { NO_FILTERS, isDefaultFilters, listBeaches, toggleGround, type BeachFilters, type TransitFilter } from '../logic';
import type { Coord } from '../sources';

import { BeachCard } from './BeachCard';
import { ChipRow, type ChipOption, type SectionT } from './kit';

const GROUNDS: readonly BeachGround[] = ['sabbia', 'ciottoli', 'scogli'];
const TRANSITS: readonly Exclude<TransitFilter, 'any'>[] = ['train', 'bus', 'carOnly'];

export interface BeachesBodyProps {
  openInMaps?: (place: { name: string; coord: Coord }) => ReactNode;
  /** Scheda da aprire subito (arriva dalla gita che la cita). */
  openId?: string;
}

export function BeachesBody({ openInMaps, openId }: BeachesBodyProps) {
  const t = useTranslations('app.guideSpiagge' as never) as unknown as SectionT;
  const [filters, setFilters] = useState<BeachFilters>(NO_FILTERS);
  const views = useMemo(() => listBeaches(filters), [filters]);

  const options: ChipOption[] = [
    ...GROUNDS.map((g) => ({ key: `g:${g}`, label: t(`filters.${g}`), selected: filters.grounds.includes(g) })),
    ...TRANSITS.map((m) => ({ key: `t:${m}`, label: t(`filters.${m}`), selected: filters.transit === m })),
    { key: 'reserve', label: t('filters.reserve'), selected: filters.reserveOnly },
  ];

  const toggle = (key: string) => {
    if (key === 'reserve') setFilters((f) => ({ ...f, reserveOnly: !f.reserveOnly }));
    else if (key.startsWith('g:')) setFilters((f) => toggleGround(f, key.slice(2) as BeachGround));
    else {
      const mode = key.slice(2) as TransitFilter;
      setFilters((f) => ({ ...f, transit: f.transit === mode ? 'any' : mode }));
    }
  };

  return (
    <View style={styles.root} testID="guide-spiagge">
      <ChipRow title={t('filters.label')} options={options} onToggle={toggle} />
      <View style={styles.countRow}>
        <AppText variant="small" color="ombra70" accessibilityLiveRegion="polite">
          {t('list.count', { count: views.length })}
        </AppText>
        {!isDefaultFilters(filters) ? <Button variant="link" label={t('filters.reset')} onPress={() => setFilters(NO_FILTERS)} /> : null}
      </View>
      {views.length === 0 ? (
        <EmptyState title={t('list.empty')} body={t('list.emptyHint')} actionLabel={t('filters.reset')} onAction={() => setFilters(NO_FILTERS)} />
      ) : (
        views.map((view) => (
          <BeachCard key={view.beach.id} beach={view.beach} straightKm={view.straightKm} fullDay={view.fullDay} openInMaps={openInMaps} initiallyOpen={view.beach.id === openId} />
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.lg },
  countRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
});
