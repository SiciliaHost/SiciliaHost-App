// La ricerca delle case: la ricerca modificabile, i filtri del sito, e le case in colonne (le stesse
// della home) o sulla mappa con i prezzi (solo le aree approssimate: vedi results.ts). È la scheda
// «Cerca» della barra (`SearchView` senza intestazione) e la rotta `/search` (con la freccia indietro).
import type { ReactNode } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { PublicProperty } from '@/api';
import { useLanguage } from '@/i18n';
import { activeFilterCount, NO_STAY_FILTERS, type StayFilters } from '@/site/stayFilters';
import { todayInRome } from '@/site/stay';
import { colors, radius, spacing, touch } from '@/theme';
import { AppText, EmptyState, ErrorState, Header, MapView, PressableScale, Screen } from '@/ui';

import { CatalogueSearchSheet } from '../components/CatalogueSearchSheet';
import { Segmented } from '../components/Controls';
import { Drawing } from '../components/Drawing';
import { FilterSheet } from '../components/FilterSheet';
import { HouseGrid } from '../components/HouseGrid';
import { PropertyCard } from '../components/PropertyCard';
import { SearchPill } from '../components/SearchPill';
import { useSearchResults } from '../data';
import { useT } from '../i18n';
import { casaHref } from '../links';
import { parseSearchQuery, type SearchQuery } from '../params';
import { buildPins, filterProperties, priceDate } from '../results';

type ViewMode = 'list' | 'map';

/** La rotta `/search`: con l'intestazione e la freccia indietro. */
export function SearchScreen() {
  const route = useT('app.core.routes');
  return <SearchView testID="route:search" header={<Header title={route('search')} />} />;
}

/** `header` assente nella scheda della barra: le schede principali non hanno intestazione. */
export function SearchView({ testID, header }: { testID: string; header?: ReactNode }) {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { language } = useLanguage();
  const today = todayInRome();
  const query = parseSearchQuery(params, today);
  const results = useSearchResults(query);
  const [filters, setFilters] = useState<StayFilters>(NO_STAY_FILTERS);
  const [view, setView] = useState<ViewMode>('list');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sheet, setSheet] = useState<'search' | 'filters' | null>(null);

  const home = useT('home');
  const filterText = useT('filters');
  const card = useT('propertyCard');
  const a = useT('app.explore.search');

  const onDate = priceDate(query, today);
  const all = results.status === 'ready' ? results.data : undefined;
  const visible = useMemo(() => filterProperties(all ?? [], filters, query.guests, onDate), [all, filters, query.guests, onDate]);
  const pins = buildPins(visible, {
    language,
    guests: query.guests,
    onDate,
    priceLabel: (price) => card('priceFromPerNight', { price }),
  });
  const selected = visible.find((property) => property.id === selectedId);
  const hidden = visible.length - pins.length;
  const filterCount = activeFilterCount(filters);
  const showMap = view === 'map' && visible.length > 0;

  const apply = (next: SearchQuery) => {
    setSheet(null);
    setSelectedId(null);
    router.setParams({
      zone: next.zone,
      checkIn: next.checkIn,
      checkOut: next.checkOut,
      guests: next.guests ? String(next.guests) : undefined,
    });
  };

  const open = (property: PublicProperty) =>
    router.push(casaHref(property.id, { checkIn: query.checkIn, checkOut: query.checkOut, guests: query.guests }));

  const compactCard = (property: PublicProperty) => (
    <PropertyCard key={property.id} property={property} guests={query.guests} onDate={onDate} compact onPress={() => open(property)} />
  );

  return (
    <Screen testID={testID} header={header} scroll={!showMap}>
      <SearchPill query={query} onPress={() => setSheet('search')} />

      {results.status === 'loading' ? <HouseGrid loading properties={[]} onDate={onDate} onOpen={open} testID="search-houses" /> : null}
      {results.status === 'error' ? <ErrorState error={results.error} onRetry={results.retry} /> : null}

      {all && all.length === 0 ? (
        <EmptyState title={a('noResultsTitle')} body={home('noResults')} actionLabel={home('noResultsAction')} onAction={() => apply({})} />
      ) : null}

      {all && all.length > 0 ? (
        <>
          <AppText variant="small" color="ombra70" accessibilityLiveRegion="polite">
            {home('resultsCount', { count: visible.length })}
          </AppText>
          <View style={styles.toolbar}>
            <PressableScale
              testID="filters-button"
              accessibilityRole="button"
              accessibilityLabel={
                filterCount > 0 ? `${filterText('button')}, ${a('activeFilters', { count: filterCount })}` : filterText('button')
              }
              onPress={() => setSheet('filters')}
              style={styles.filters}
            >
              <Drawing name="filters" size={20} color={colors.ombra} />
              <AppText variant="bodyStrong">{filterCount > 0 ? `${filterText('button')} (${filterCount})` : filterText('button')}</AppText>
            </PressableScale>
            <Segmented
              accessibilityLabel={a('viewLabel')}
              value={view}
              onChange={setView}
              options={[
                { key: 'list', label: home('listTab') },
                { key: 'map', label: home('mapTab') },
              ]}
            />
          </View>

          {visible.length === 0 ? (
            <EmptyState title={filterText('noMatch')} actionLabel={filterText('noMatchAction')} onAction={() => setFilters(NO_STAY_FILTERS)} />
          ) : null}

          {view === 'list' ? <HouseGrid properties={visible} guests={query.guests} onDate={onDate} onOpen={open} testID="search-houses" /> : null}

          {showMap ? (
            <>
              <MapView
                mode="pins"
                pins={pins}
                activeId={selected?.id ?? null}
                onPinPress={setSelectedId}
                accessibilityLabel={home('mapLabel')}
                style={styles.map}
              />
              <View accessibilityLiveRegion="polite" style={styles.below}>
                {selected ? (
                  compactCard(selected)
                ) : (
                  <AppText variant="small" color="ombra70">
                    {home('mapPickHint')}
                  </AppText>
                )}
                {hidden > 0 ? (
                  <AppText variant="small" color="ombra45">
                    {home('mapNotShown', { count: hidden })}
                  </AppText>
                ) : null}
              </View>
            </>
          ) : null}
        </>
      ) : null}

      {sheet === 'search' ? <CatalogueSearchSheet initial={query} today={today} onClose={() => setSheet(null)} onSubmit={apply} /> : null}
      {sheet === 'filters' ? (
        <FilterSheet filters={filters} onChange={setFilters} resultCount={visible.length} onClose={() => setSheet(null)} />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  toolbar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  filters: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: touch.min,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.ombra25,
    backgroundColor: colors.calcePuro,
  },
  // La mappa prende lo spazio che resta; sotto, la casa scelta.
  map: { flex: 1, aspectRatio: undefined, minHeight: 200 },
  below: { gap: spacing.sm },
});
