// La scheda «Eventi»: niente intestazione, il titolo è la prima riga. Un solo caricamento; poi
// in cima «In primo piano», al centro i filtri (categoria in un foglio, gratis/oggi/domani/weekend,
// date dal calendario, elenco o mappa) e sotto gli altri eventi a pagine da 10. Tutto sul telefono.
import { useRouter } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View, FlatList } from 'react-native';

import { listEvents } from '@/api';
import { Segmented } from '@/features/explore/components/Controls';
import { dateSpan, shortDate } from '@/features/explore/dates';
import { useLanguage } from '@/i18n';
import type { PublicEvent } from '@/site/api';
import { romeCalendarDay } from '@/site/eventDate';
import type { EventGenre } from '@/site/types';
import { colors, spacing } from '@/theme';
import { AppText, Button, EmptyState, ErrorState, LoadingState, MapView, Screen, useTabBarInset } from '@/ui';

import { Chip } from '../components/Chip';
import { EventCard } from '../components/EventCard';
import { FeaturedEventsRail } from '../components/FeaturedEventsRail';
import { FilterButton } from '../components/FilterButton';
import { useAsync } from '../useAsync';
import { useT } from '../useT';
import { CategorySheet } from './CategorySheet';
import { DatesSheet } from './DatesSheet';
import {
  activeFilterCount,
  applyEventsQuery,
  eventPins,
  genreCounts,
  isRunning,
  NO_EVENTS_QUERY,
  paginate,
  QUICK_WHEN,
  setQuick,
  setRange,
  withoutFeatured,
  type DayRange,
  type EventsQuery,
  type QuickWhen,
} from './eventsModel';
import { featuredEvents } from './featured';

const TESTID = 'route:(tabs)/eventi';

type ViewMode = 'list' | 'map';

interface Loaded {
  events: PublicEvent[];
  /** L'ora del caricamento: «oggi», «in corso» e «finito» si decidono su questa. */
  loadedAt: number;
}

async function loadAll(): Promise<Loaded> {
  return { events: await listEvents(), loadedAt: Date.now() };
}

export function EventsScreen() {
  const t = useT('events');
  const a = useT('app.events.list');
  const f = useT('app.events.featured');
  const router = useRouter();
  const { language } = useLanguage();
  const inset = useTabBarInset();
  const data = useAsync(loadAll, 'events');
  const [query, setQuery] = useState<EventsQuery>(NO_EVENTS_QUERY);
  const [view, setView] = useState<ViewMode>('list');
  const [pageIndex, setPageIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sheet, setSheet] = useState<'category' | 'dates' | null>(null);
  const list = useRef<FlatList<PublicEvent>>(null);
  const listTop = useRef(0);

  const loaded = data.state.status === 'ready' ? data.state.data : null;
  const nowMs = loaded?.loadedAt ?? 0;
  const filtering = activeFilterCount(query) > 0;

  const matching = useMemo(() => (loaded ? applyEventsQuery(loaded.events, query, nowMs) : []), [loaded, query, nowMs]);
  const featured = useMemo(() => (loaded ? featuredEvents(loaded.events, nowMs).map((entry) => entry.event) : []), [loaded, nowMs]);
  const genres = useMemo(() => (loaded ? genreCounts(loaded.events, nowMs) : []), [loaded, nowMs]);
  // Con un filtro acceso l'elenco mostra tutto ciò che corrisponde; senza, gli eventi del primo
  // piano sono già lì sopra e non si ripetono.
  const listed = useMemo(() => (filtering ? matching : withoutFeatured(matching, featured)), [filtering, matching, featured]);
  const page = paginate(listed, pageIndex);

  const change = (next: EventsQuery) => {
    setQuery(next);
    setPageIndex(0);
    setSelectedId(null);
  };
  const toggleQuick = (kind: QuickWhen) => change(setQuick(query, query.quick === kind ? null : kind));
  const applyRange = (range: DayRange | null) => {
    setSheet(null);
    change(setRange(query, range));
  };
  const goToPage = (index: number) => {
    setPageIndex(index);
    list.current?.scrollToOffset({ offset: listTop.current, animated: false });
  };

  const titleBlock = (
    <AppText variant="title" accessibilityRole="header">
      {t('title')}
    </AppText>
  );

  if (!loaded) {
    return (
      <Screen testID={TESTID} scroll>
        {titleBlock}
        {data.state.status === 'error' ? <ErrorState error={data.state.error} onRetry={data.reload} /> : <LoadingState rows={3} />}
      </Screen>
    );
  }

  const genreLabel = (genre: EventGenre) => t(`genres.${genre}`);
  const rangeLabel = query.range
    ? query.range.from === query.range.to
      ? shortDate(query.range.from, language)
      : dateSpan(query.range.from, query.range.to, language)
    : null;

  const controls = (
    <View style={styles.controls}>
      <View style={styles.buttons}>
        <FilterButton
          testID="category-button"
          label={a('categoryButton', { value: query.genre ? genreLabel(query.genre) : a('allCategories') })}
          selected={query.genre !== null}
          onPress={() => setSheet('category')}
        />
        <FilterButton
          testID="dates-button"
          drawing="calendar"
          label={rangeLabel ?? a('dates')}
          accessibilityLabel={rangeLabel ? a('datesButton', { value: rangeLabel }) : a('dates')}
          selected={rangeLabel !== null}
          onPress={() => setSheet('dates')}
        />
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        accessibilityLabel={a('quickFilters')}
        style={styles.chipScroll}
        contentContainerStyle={styles.chips}
      >
        <Chip role="checkbox" label={a('free')} selected={query.free} onPress={() => change({ ...query, free: !query.free })} />
        {QUICK_WHEN.map((kind) => (
          <Chip key={kind} role="checkbox" label={a(kind)} selected={query.quick === kind} onPress={() => toggleQuick(kind)} />
        ))}
      </ScrollView>
      <View style={styles.viewRow}>
        <Segmented
          accessibilityLabel={t('viewToggle')}
          value={view}
          onChange={setView}
          options={[
            { key: 'list', label: t('viewList') },
            { key: 'map', label: t('viewMap') },
          ]}
        />
        {filtering && matching.length > 0 ? <Button variant="link" label={t('resetFilters')} onPress={() => change(NO_EVENTS_QUERY)} /> : null}
      </View>
    </View>
  );

  const sheets = (
    <>
      {sheet === 'category' ? (
        <CategorySheet
          genres={genres}
          value={query.genre}
          onSelect={(genre) => {
            setSheet(null);
            change({ ...query, genre });
          }}
          onClose={() => setSheet(null)}
        />
      ) : null}
      {sheet === 'dates' ? (
        <DatesSheet
          value={query.range}
          today={romeCalendarDay(nowMs)}
          countFor={(range) => applyEventsQuery(loaded.events, setRange(query, range), nowMs).length}
          onApply={applyRange}
          onClose={() => setSheet(null)}
        />
      ) : null}
    </>
  );

  const noEvents = loaded.events.length === 0;
  const empty = noEvents ? (
    <EmptyState title={t('noEvents')} actionLabel={t('submitLink')} onAction={() => router.push('/eventi/proponi')} />
  ) : (
    <EmptyState title={t('noResults')} actionLabel={t('resetFilters')} onAction={() => change(NO_EVENTS_QUERY)} />
  );

  if (view === 'map') {
    const { pins, withoutPosition } = eventPins(matching, language);
    const selected = matching.find((event) => event.id === selectedId);
    return (
      <Screen testID={TESTID} tabBarInset="none" flush>
        <View style={[styles.mapScreen, { paddingBottom: inset + spacing.md }]}>
          {titleBlock}
          {controls}
          {matching.length === 0 ? (
            empty
          ) : pins.length === 0 ? (
            <EmptyState title={a('mapEmptyTitle')} body={a('mapEmptyBody')} actionLabel={a('mapEmptyAction')} onAction={() => setView('list')} />
          ) : (
            <>
              <MapView mode="pins" pins={pins} activeId={selected?.id ?? null} onPinPress={setSelectedId} accessibilityLabel={t('mapLabel')} style={styles.map} />
              <View accessibilityLiveRegion="polite" style={styles.below}>
                {selected ? (
                  <EventCard event={selected} running={isRunning(selected, nowMs)} />
                ) : (
                  <AppText variant="small" color="ombra70">
                    {a('mapPickHint')}
                  </AppText>
                )}
                {withoutPosition > 0 ? (
                  <AppText variant="small" color="ombra45">
                    {t('notOnMap', { count: withoutPosition })}
                  </AppText>
                ) : null}
              </View>
            </>
          )}
        </View>
        {sheets}
      </Screen>
    );
  }

  const heading = filtering ? a('count', { count: matching.length }) : featured.length > 0 ? a('others') : a('allEvents');
  const showList = filtering || listed.length > 0;

  const header = (
    <View style={styles.header}>
      {titleBlock}
      {data.refreshError ? (
        <AppText variant="small" color="coralloFondo" accessibilityRole="alert">
          {a('refreshFailed')}
        </AppText>
      ) : null}
      {featured.length > 0 ? (
        <View style={styles.featured}>
          <AppText variant="headline" accessibilityRole="header">
            {f('title')}
          </AppText>
          <FeaturedEventsRail events={featured} nowMs={nowMs} />
        </View>
      ) : null}
      {controls}
      {showList && !noEvents && listed.length > 0 ? (
        <AppText variant="headline" accessibilityRole="header" onLayout={(event) => (listTop.current = event.nativeEvent.layout.y)}>
          {heading}
        </AppText>
      ) : null}
    </View>
  );

  const footer = (
    <View style={styles.footer}>
      {page.pageCount > 1 ? (
        <View style={styles.pager}>
          <Button
            variant="secondary"
            label={a('previous')}
            disabled={page.page === 0}
            onPress={() => goToPage(page.page - 1)}
            style={styles.pagerButton}
          />
          <Button
            variant="secondary"
            label={a('next', { count: page.nextCount })}
            disabled={page.nextCount === 0}
            onPress={() => goToPage(page.page + 1)}
            style={styles.pagerButton}
          />
        </View>
      ) : null}
      {page.pageCount > 1 ? (
        <AppText variant="small" color="ombra70" align="center" accessibilityLiveRegion="polite">
          {a('pageOf', { page: page.page + 1, total: page.pageCount })}
        </AppText>
      ) : null}
      {!noEvents ? (
        <View style={styles.submit}>
          <AppText color="ombra70">{t('submitPrompt')}</AppText>
          <Button variant="secondary" label={t('submitLink')} onPress={() => router.push('/eventi/proponi')} />
        </View>
      ) : null}
    </View>
  );

  return (
    <Screen testID={TESTID} tabBarInset="none" flush>
      <FlatList
        ref={list}
        data={page.items}
        keyExtractor={(event) => event.id}
        renderItem={({ item }) => <EventCard event={item} running={isRunning(item, nowMs)} />}
        ItemSeparatorComponent={Separator}
        ListHeaderComponent={header}
        ListEmptyComponent={filtering || noEvents ? empty : undefined}
        ListFooterComponent={footer}
        contentContainerStyle={[styles.content, { paddingBottom: inset + spacing.md }]}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={data.refreshing} onRefresh={() => void data.refresh()} tintColor={colors.ombra} />}
      />
      {sheets}
    </Screen>
  );
}

const Separator = () => <View style={styles.separator} />;

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.gutter },
  header: { gap: spacing.lg, marginBottom: spacing.lg },
  featured: { gap: spacing.md },
  controls: { gap: spacing.md },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  // Le pillole scorrono fino al bordo dello schermo, non si fermano al margine.
  chipScroll: { marginHorizontal: -spacing.gutter, flexGrow: 0 },
  chips: { gap: spacing.sm, paddingHorizontal: spacing.gutter },
  viewRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  separator: { height: spacing.lg },
  footer: { gap: spacing.md, marginTop: spacing.xl },
  pager: { flexDirection: 'row', gap: spacing.md },
  pagerButton: { flex: 1 },
  submit: { gap: spacing.md, marginTop: spacing.lg, alignItems: 'flex-start' },
  mapScreen: { flex: 1, gap: spacing.md, paddingHorizontal: spacing.gutter },
  map: { flex: 1, aspectRatio: undefined, minHeight: 200 },
  below: { gap: spacing.sm },
});
