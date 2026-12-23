// «Intorno a me» (/guida/intorno): per chi è per strada, che cosa c'è a pochi passi. Luoghi della
// guida e curiosità in ordine di distanza, elenco o mappa. La posizione resta nello stato di questa
// schermata (`useOrigin`): non si salva, non si scrive nei log, non va in rotte né in rete, e si
// aggiorna solo a richiesta.
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Segmented } from '@/features/explore/components/Controls';
import { CENTER_POINT, useOrigin } from '@/features/transit/useOrigin';
import type { Origin } from '@/features/transit/types';
import { useLanguage } from '@/i18n';
import { spacing } from '@/theme';
import { ActiveFilters, AppText, Button, FilterGroup, FiltersButton, FiltersSheet, Header, MapView, Screen, type ActiveFilter, type MapPin } from '@/ui';

import { useGuideT } from '../useT';
import { FilterChips, ToggleChip } from '../worlds/musei/FilterChips';
import { useNow } from '../worlds/musei/useNow';

import { AroundRow } from './AroundRows';
import { aroundEntries, distanceText, MAX_RADIUS_M, nextRadius, RADII_M, within, type AroundEntry, type AroundKind } from './logic';
import { OriginPanel } from './OriginPanel';

export const PAGE = 20;
/** Oltre, sulla mappa le pillole si coprono a vicenda. */
export const MAP_PINS = 20;
const ME = 'me';
const KINDS: AroundKind[] = ['all', 'places', 'stories'];

const short = (name: string) => (name.length > 18 ? `${name.slice(0, 17)}…` : name);

export function AroundScreen({ now: fixedNow }: { now?: Date }) {
  const t = useGuideT('around');
  const origin = useOrigin();
  const { state } = origin;

  // L'ultimo punto buono resta mentre si aggiorna la posizione o se l'aggiornamento fallisce.
  const [last, setLast] = useState<Origin | null>(null);
  if (state.status === 'ready' && state.origin !== last) setLast(state.origin);
  const from = state.status === 'ready' ? state.origin : last;

  return (
    <Screen testID="route:guida/intorno" scroll header={<Header title={t('title')} />}>
      <OriginPanel origin={origin} from={from} />
      {from ? <AroundList from={from} now={fixedNow} onCenter={origin.choose} /> : null}
    </Screen>
  );
}

function AroundList({ from, now: fixedNow, onCenter }: { from: Origin; now?: Date; onCenter: ReturnType<typeof useOrigin>['choose'] }) {
  const t = useGuideT('around');
  const catalog = useGuideT('catalog');
  const router = useRouter();
  const { language } = useLanguage();
  const now = useNow(60_000, fixedNow);
  const [kind, setKind] = useState<AroundKind>('all');
  const [openOnly, setOpenOnly] = useState(false);
  const [radius, setRadius] = useState<number>(RADII_M[0]);
  const [shown, setShown] = useState(PAGE);
  const [view, setView] = useState<'list' | 'map'>('list');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [active, setActive] = useState<string | null>(null);

  const entries = useMemo(() => aroundEntries(from.point, { kind, openAt: openOnly ? now : null }), [from, kind, openOnly, now]);
  const visible = within(entries, radius);
  const wider = nextRadius(entries, radius);
  // Lontano da tutto: si guarda senza «Aperti ora», che è un filtro e non una distanza.
  const nearest = useMemo(() => aroundEntries(from.point, { kind: 'all', openAt: null })[0], [from]);
  const far = !nearest || nearest.meters > MAX_RADIUS_M;

  const changeKind = (next: AroundKind) => {
    setKind(next);
    if (next === 'stories') setOpenOnly(false);
    setShown(PAGE);
  };
  const changeOpen = (next: boolean) => {
    setOpenOnly(next);
    setShown(PAGE);
  };
  const reset = () => {
    changeKind('all');
    changeOpen(false);
  };
  const filters: ActiveFilter[] = [
    ...(kind !== 'all' ? [{ id: 'kind', label: t(`kind.${kind}`), onRemove: () => changeKind('all') }] : []),
    ...(openOnly ? [{ id: 'open', label: catalog('filters.openNow'), onRemove: () => changeOpen(false) }] : []),
  ];
  const radiusLabel = `${radius / 1000} km`;

  if (far) {
    return (
      <View style={styles.group} testID="around-far">
        <AppText variant="headline" accessibilityRole="header">
          {t('far.title')}
        </AppText>
        {nearest ? <AppText color="ombra70">{t('far.body', { name: nearest.name, distance: distanceText(nearest.meters, language) })}</AppText> : null}
        {from.kind === 'center' ? null : <Button variant="secondary" label={t('origin.center')} onPress={() => onCenter('center', CENTER_POINT)} testID="around-far-center" />}
        <Button variant="secondary" label={t('far.all')} onPress={() => router.push('/guida/luoghi')} testID="around-far-catalog" />
      </View>
    );
  }

  const places = visible.filter((entry) => entry.type === 'place').length;
  const onMap = visible.slice(0, MAP_PINS);
  const activeEntry = onMap.find((entry) => entry.key === active) ?? null;
  const pin = (entry: AroundEntry): MapPin => ({
    id: entry.key,
    lat: entry.point.lat,
    lng: entry.point.lng,
    // Le curiosità si leggono «Curiosità»: il nome sta nella scheda sotto la mappa.
    label: entry.type === 'place' ? short(entry.name) : t('story'),
    accessibilityLabel: entry.type === 'place' ? entry.name : `${t('story')}: ${entry.name}`,
  });
  const pins: MapPin[] = [...onMap.map(pin), { id: ME, ...from.point, label: t(from.kind === 'gps' ? 'map.you' : 'map.center') }];
  const open = (href: Parameters<typeof router.push>[0]) => router.push(href);

  const more =
    view === 'list' && visible.length > shown ? (
      <Button variant="secondary" label={t('more', { count: Math.min(PAGE, visible.length - shown) })} onPress={() => setShown(shown + PAGE)} testID="around-more" />
    ) : wider ? (
      <Button variant="secondary" label={t('wider', { radius: `${wider / 1000} km` })} onPress={() => setRadius(wider)} testID="around-wider" />
    ) : null;

  return (
    <>
      <View style={styles.toolbar}>
        <View>
          <FiltersButton testID="around-filters" count={filters.length} onPress={() => setSheetOpen(true)} />
        </View>
        <Segmented
          accessibilityLabel={catalog('view.label')}
          value={view}
          onChange={setView}
          options={[
            { key: 'list', label: catalog('view.list') },
            { key: 'map', label: catalog('view.map') },
          ]}
        />
      </View>
      <ActiveFilters items={filters} onReset={reset} testID="around-active-filters" />
      <View>
        <AppText variant="small" accessibilityLiveRegion="polite" testID="around-count">
          {t('count', { places, stories: visible.length - places, radius: radiusLabel })}
        </AppText>
        <AppText variant="small" color="ombra70">
          {t('estimate')}
        </AppText>
      </View>

      {visible.length === 0 ? (
        <View style={styles.group} testID="around-empty">
          <AppText color="ombra70">{t(filters.length > 0 ? 'emptyFiltered' : 'empty', { radius: radiusLabel })}</AppText>
          {filters.length > 0 ? <Button variant="secondary" label={catalog('filters.reset')} onPress={reset} /> : null}
        </View>
      ) : view === 'list' ? (
        visible.slice(0, shown).map((entry) => <AroundRow key={entry.key} entry={entry} now={now} onOpenPlace={open} />)
      ) : (
        <View style={styles.group}>
          <MapView mode="pins" pins={pins} activeId={active} onPinPress={(id) => (id === ME ? null : setActive(id))} accessibilityLabel={t('map.label')} style={styles.map} />
          {visible.length > MAP_PINS ? (
            <AppText variant="small" color="ombra70">
              {t('map.limit', { count: MAP_PINS })}
            </AppText>
          ) : null}
          {activeEntry ? (
            <AroundRow entry={activeEntry} now={now} onOpenPlace={open} />
          ) : (
            <AppText variant="small" color="ombra70">
              {t('map.hint')}
            </AppText>
          )}
        </View>
      )}

      {more}

      <AppText variant="caption" color="ombra70">
        {catalog('photoNote')}
      </AppText>

      {sheetOpen ? (
        <FiltersSheet testID="around-sheet" count={filters.length} resultLabel={t('show', { count: visible.length })} onReset={reset} onClose={() => setSheetOpen(false)}>
          <FilterGroup title={t('kind.label')}>
            <FilterChips testID="around-kind" accessibilityLabel={t('kind.label')} value={kind} onChange={changeKind} options={KINDS.map((id) => ({ id, label: t(`kind.${id}`) }))} />
          </FilterGroup>
          {kind === 'stories' ? null : (
            <FilterGroup title={catalog('filters.opening')}>
              <ToggleChip testID="around-open-now" label={catalog('filters.openNow')} value={openOnly} onChange={changeOpen} />
            </FilterGroup>
          )}
        </FiltersSheet>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  toolbar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  group: { gap: spacing.md },
  map: { aspectRatio: 1 },
});
