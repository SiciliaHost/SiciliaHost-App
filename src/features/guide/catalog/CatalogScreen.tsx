// «Luoghi di Palermo»: tutto il catalogo, esplorabile. Ricerca per nome e quartiere, filtri in un
// foglio (categoria, tema, «aperti ora») e due viste: elenco e mappa. Ogni luogo apre la sua scheda.
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useLanguage } from '@/i18n';
import { colors, spacing } from '@/theme';
import { ActiveFilters, AppText, Button, FilterGroup, FiltersButton, FiltersSheet, Input, MapView, type ActiveFilter, type MapPin } from '@/ui';

import { GuideShell } from '../components/GuideShell';
import { GuideSection } from '../components/GuideWorld';
import { pickText } from '../localized';
import { useGuideT } from '../useT';
import { FilterChips, ToggleChip } from '../worlds/musei/FilterChips';
import { useNow } from '../worlds/musei/useNow';

import { CATALOG, placeHref } from './data';
import { byName, countByCategory, filterCatalog } from './logic';
import { PlaceRow } from './PlaceRow';
import { CATALOG_CATEGORIES, type CatalogCategory, type CatalogTag } from './types';

/** I temi che si offrono come filtro: i più usati, non tutte le etichette. */
export const THEME_FILTERS = ['arabNorman', 'baroque', 'liberty', 'kids', 'streetfood', 'evening', 'panorama', 'garden'] as const satisfies readonly CatalogTag[];
const PAGE = 20;

type View_ = 'list' | 'map';

export function CatalogScreen({ now: fixedNow, initialCategory = 'all' }: { now?: Date; initialCategory?: CatalogCategory | 'all' }) {
  const t = useGuideT('catalog');
  const router = useRouter();
  const { language } = useLanguage();
  const now = useNow(60_000, fixedNow);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CatalogCategory | 'all'>(initialCategory);
  const [theme, setTheme] = useState<CatalogTag | 'any'>('any');
  const [openOnly, setOpenOnly] = useState(false);
  const [view, setView] = useState<View_>('list');
  const [shown, setShown] = useState(PAGE);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [active, setActive] = useState<string | null>(null);

  const counts = useMemo(() => countByCategory(CATALOG), []);
  const visible = useMemo(
    () =>
      filterCatalog(CATALOG, { category, tag: theme === 'any' ? null : theme, query, openAt: openOnly ? now : null }, (place) => pickText(place.summary, language)).sort(byName),
    [category, theme, query, openOnly, now, language]
  );
  const pins: MapPin[] = visible.map((place) => ({ id: place.id, lat: place.coordinates.lat, lng: place.coordinates.lng, label: place.name.length > 18 ? `${place.name.slice(0, 17)}…` : place.name, accessibilityLabel: place.name }));
  const activePlace = visible.find((place) => place.id === active) ?? null;
  // Ogni cambio di filtro riparte dalla prima pagina. La ricerca non è un filtro: non si azzera.
  const change =
    <T,>(set: (value: T) => void) =>
    (value: T) => {
      set(value);
      setShown(PAGE);
    };
  const changeCategory = change(setCategory);
  const changeTheme = change(setTheme);
  const changeOpen = change(setOpenOnly);
  const reset = () => {
    changeCategory('all');
    changeTheme('any');
    changeOpen(false);
  };
  const activeFilters: ActiveFilter[] = [
    ...(category !== 'all' ? [{ id: 'category', label: t(`cat.${category}`), onRemove: () => changeCategory('all') }] : []),
    ...(theme !== 'any' ? [{ id: 'theme', label: t(`tag.${theme}`), onRemove: () => changeTheme('any') }] : []),
    ...(openOnly ? [{ id: 'open', label: t('filters.openNow'), onRemove: () => changeOpen(false) }] : []),
  ];

  return (
    <GuideShell testID="route:guida/luoghi" title={t('title')} lead={t('lead')} art="musei" accent={colors.cielo}>
      <View style={styles.links}>
        <Button variant="secondary" label={t('links.routes')} onPress={() => router.push('/guida/percorsi')} testID="catalog-link-routes" />
      </View>

      <GuideSection title={t('explore.title')}>
        <Input
          label={t('search.label')}
          placeholder={t('search.placeholder')}
          value={query}
          onChangeText={(text) => {
            setQuery(text);
            setShown(PAGE);
          }}
          returnKeyType="search"
          autoCorrect={false}
          clearButtonMode="while-editing"
          testID="catalog-search"
        />
        <View style={styles.toolbar}>
          <FiltersButton testID="catalog-filters" count={activeFilters.length} onPress={() => setSheetOpen(true)} />
          <View style={styles.viewSwitch}>
            <FilterChips
              testID="catalog-view"
              accessibilityLabel={t('view.label')}
              value={view}
              onChange={setView}
              options={[
                { id: 'list', label: t('view.list') },
                { id: 'map', label: t('view.map') },
              ]}
            />
          </View>
        </View>
        <ActiveFilters items={activeFilters} onReset={reset} testID="catalog-active-filters" />
        <AppText variant="small" color="ombra70" accessibilityLiveRegion="polite" testID="catalog-count">
          {t('count', { count: visible.length })}
        </AppText>
      </GuideSection>

      {view === 'map' && pins.length > 0 ? (
        <View style={styles.map}>
          <MapView mode="pins" pins={pins} activeId={active} onPinPress={setActive} accessibilityLabel={t('map.label')} style={styles.mapFrame} />
          {activePlace ? (
            <PlaceRow place={activePlace} now={now} onPress={() => router.push(placeHref(activePlace.id))} testID="catalog-map-active" />
          ) : (
            <AppText variant="small" color="ombra70">
              {t('map.hint')}
            </AppText>
          )}
        </View>
      ) : null}

      {view === 'list' ? (
        <View style={styles.list}>
          {visible.slice(0, shown).map((place) => (
            <PlaceRow key={place.id} place={place} now={now} onPress={() => router.push(placeHref(place.id))} testID={`place-row:${place.id}`} />
          ))}
          {visible.length > shown ? <Button variant="secondary" label={t('more', { count: Math.min(PAGE, visible.length - shown) })} onPress={() => setShown((value) => value + PAGE)} testID="catalog-more" /> : null}
        </View>
      ) : null}

      <AppText variant="caption" color="ombra70">
        {t('photoNote')}
      </AppText>

      {visible.length === 0 ? (
        <View style={styles.empty} testID="catalog-empty">
          <AppText color="ombra70">{t('empty')}</AppText>
          {activeFilters.length > 0 ? (
            <Button variant="secondary" label={t('filters.reset')} onPress={reset} />
          ) : query !== '' ? (
            <Button variant="secondary" label={t('search.clear')} onPress={() => change(setQuery)('')} />
          ) : null}
        </View>
      ) : null}

      {sheetOpen ? (
        <FiltersSheet
          testID="catalog-sheet"
          count={activeFilters.length}
          resultLabel={t('show', { count: visible.length })}
          onReset={reset}
          onClose={() => setSheetOpen(false)}
        >
          <FilterGroup title={t('filters.category')}>
            <FilterChips
              testID="catalog-category"
              accessibilityLabel={t('filters.category')}
              value={category}
              onChange={changeCategory}
              options={[{ id: 'all' as const, label: `${t('cat.all')} (${counts.all})` }, ...CATALOG_CATEGORIES.filter((id) => counts[id] > 0).map((id) => ({ id, label: `${t(`cat.${id}`)} (${counts[id]})` }))]}
            />
          </FilterGroup>
          <FilterGroup title={t('filters.theme')}>
            <FilterChips
              testID="catalog-theme"
              accessibilityLabel={t('filters.theme')}
              value={theme}
              onChange={changeTheme}
              options={[{ id: 'any' as const, label: t('filters.anyTheme') }, ...THEME_FILTERS.map((id) => ({ id, label: t(`tag.${id}`) }))]}
            />
          </FilterGroup>
          <FilterGroup title={t('filters.opening')}>
            <ToggleChip testID="catalog-open-now" label={t('filters.openNow')} value={openOnly} onChange={changeOpen} />
          </FilterGroup>
        </FiltersSheet>
      ) : null}
    </GuideShell>
  );
}

const styles = StyleSheet.create({
  links: { gap: spacing.sm },
  toolbar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  viewSwitch: { flexShrink: 1, minWidth: 180 },
  list: { gap: spacing.md },
  map: { gap: spacing.md },
  mapFrame: { aspectRatio: 1 },
  empty: { gap: spacing.md },
});
