// La scheda «Eventi»: niente intestazione, il titolo è la prima riga. Un solo caricamento, poi
// genere, periodo e ricerca filtrano sul telefono (come sul sito).
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, SectionList, StyleSheet, View } from 'react-native';

import { listEvents } from '@/api';
import { useLanguage } from '@/i18n';
import type { PublicEvent } from '@/site/api';
import { NO_EVENT_FILTERS, type EventFilters } from '@/site/eventFilters';
import { colors, spacing } from '@/theme';
import { AppText, Button, EmptyState, ErrorState, Input, LoadingState, Screen, useTabBarInset } from '@/ui';

import { Chip } from '../components/Chip';
import { EventCard } from '../components/EventCard';
import { useAsync } from '../useAsync';
import { useT } from '../useT';
import { buildEventList, genresOf, WHEN_PRESETS } from './eventsModel';

const TESTID = 'route:(tabs)/eventi';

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
  const router = useRouter();
  const { language } = useLanguage();
  const inset = useTabBarInset();
  const data = useAsync(loadAll, 'events');
  const [filters, setFilters] = useState<EventFilters>(NO_EVENT_FILTERS);

  const loaded = data.state.status === 'ready' ? data.state.data : null;
  const list = useMemo(
    () =>
      loaded
        ? buildEventList(loaded.events, filters, {
            nowMs: loaded.loadedAt,
            locale: language,
            genreLabel: (genre) => t(`genres.${genre}`),
          })
        : null,
    [loaded, filters, language, t]
  );
  const genres = useMemo(() => (loaded ? genresOf(loaded.events, loaded.loadedAt) : []), [loaded]);

  const titleBlock = (
    <View style={styles.titleBlock}>
      <AppText variant="title" accessibilityRole="header">
        {t('title')}
      </AppText>
      <AppText color="ombra70">{t('subtitle')}</AppText>
    </View>
  );

  if (!loaded || !list) {
    return (
      <Screen testID={TESTID} scroll>
        {titleBlock}
        {data.state.status === 'error' ? <ErrorState error={data.state.error} onRetry={data.reload} /> : <LoadingState rows={3} />}
      </Screen>
    );
  }

  const reset = () => setFilters(NO_EVENT_FILTERS);
  const header = (
    <View style={styles.header}>
      {titleBlock}
      {data.refreshError ? (
        <AppText variant="small" color="coralloFondo" accessibilityRole="alert">
          {a('refreshFailed')}
        </AppText>
      ) : null}
      <Input
        label={t('searchLabel')}
        placeholder={t('searchPlaceholder')}
        value={filters.query}
        onChangeText={(query) => setFilters((current) => ({ ...current, query }))}
        maxLength={100}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        clearButtonMode="while-editing"
      />
      <ChipRow label={a('genreFilter')}>
        <Chip label={t('allGenres')} selected={filters.genre === null} onPress={() => setFilters({ ...filters, genre: null })} />
        {genres.map((genre) => (
          <Chip key={genre} label={t(`genres.${genre}`)} selected={filters.genre === genre} onPress={() => setFilters({ ...filters, genre })} />
        ))}
      </ChipRow>
      <ChipRow label={a('whenFilter')}>
        {WHEN_PRESETS.map((kind) => (
          <Chip key={kind} label={t(`when.${kind}`)} selected={filters.when.kind === kind} onPress={() => setFilters({ ...filters, when: { kind } })} />
        ))}
      </ChipRow>
    </View>
  );

  const sections = [
    { key: 'running', title: t('runningTitle'), running: true, data: list.running },
    // Con soli eventi in arrivo il titolo «In arrivo» non serve.
    { key: 'upcoming', title: list.running.length > 0 ? t('upcomingTitle') : '', running: false, data: list.upcoming },
  ].filter((section) => section.data.length > 0);

  const footer = (
    <View style={styles.footer}>
      <AppText color="ombra70">{t('submitPrompt')}</AppText>
      <Button variant="secondary" label={t('submitLink')} onPress={() => router.push('/eventi/proponi')} />
    </View>
  );

  return (
    <Screen testID={TESTID} tabBarInset="none" flush>
      <SectionList
        sections={sections}
        keyExtractor={(event) => event.id}
        renderItem={({ item, section }) => <EventCard event={item} running={section.running} />}
        renderSectionHeader={({ section }) =>
          section.title ? (
            <AppText variant="headline" accessibilityRole="header" style={styles.sectionTitle}>
              {section.title}
            </AppText>
          ) : null
        }
        stickySectionHeadersEnabled={false}
        ItemSeparatorComponent={Separator}
        ListHeaderComponent={header}
        ListEmptyComponent={
          loaded.events.length === 0 ? (
            <EmptyState title={t('noEvents')} actionLabel={t('submitLink')} onAction={() => router.push('/eventi/proponi')} />
          ) : (
            <EmptyState title={t('noResults')} actionLabel={t('resetFilters')} onAction={reset} />
          )
        }
        ListFooterComponent={loaded.events.length > 0 ? footer : undefined}
        contentContainerStyle={[styles.content, { paddingBottom: inset + spacing.md }]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={<RefreshControl refreshing={data.refreshing} onRefresh={() => void data.refresh()} tintColor={colors.ombra} />}
      />
    </Screen>
  );
}

function ChipRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityLabel={label}
      style={styles.chipScroll}
      contentContainerStyle={styles.chips}
    >
      {children}
    </ScrollView>
  );
}

const Separator = () => <View style={styles.separator} />;

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.gutter },
  header: { gap: spacing.md, marginBottom: spacing.lg },
  titleBlock: { gap: spacing.xs },
  // Le pillole scorrono fino al bordo dello schermo, non si fermano al margine.
  chipScroll: { marginHorizontal: -spacing.gutter, flexGrow: 0 },
  chips: { gap: spacing.sm, paddingHorizontal: spacing.gutter },
  sectionTitle: { marginBottom: spacing.md },
  separator: { height: spacing.lg },
  footer: { gap: spacing.md, marginTop: spacing.xl, alignItems: 'flex-start' },
});
