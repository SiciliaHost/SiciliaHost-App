// La scheda «Esplora»: ricerca a pillola con il meteo ridotto a icona e gradi, il megamenù (Cerca,
// Eventi, Palermo, Profilo), due slider gemelli (eventi in primo piano, Esplora Palermo) e le case
// in colonne. Niente titolo né testi da sito. La Guida completa è la scheda «Palermo».
import { useLocalSearchParams, useRootNavigationState, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';
import { todayInRome } from '@/site/stay';
import { EmptyState, ErrorState, Screen, TAB_EDGES } from '@/ui';

import { DiscoverSection } from '../components/DiscoverSection';
import { FeaturedEventsSection } from '../components/FeaturedEventsSection';
import { HouseGrid } from '../components/HouseGrid';
import { MegaMenu } from '../components/MegaMenu';
import { SearchPill } from '../components/SearchPill';
import { SearchSheet } from '../components/SearchSheet';
import { zonesOf } from '../components/CatalogueSearchSheet';
import { WeatherChip, WeatherCredit } from '../components/WeatherChip';
import { useCatalogue } from '../data';
import { useT } from '../i18n';
import { casaHref, searchHref } from '../links';
import { hasSearch, parseSearchQuery } from '../params';
import { useWeather } from '../weather/useWeather';

export function HomeScreen() {
  const router = useRouter();
  const ready = !!useRootNavigationState()?.key;
  const params = useLocalSearchParams();
  const today = todayInRome();
  const catalogue = useCatalogue();
  const [searching, setSearching] = useState(false);
  const explore = useT('app.explore.search');
  const weather = useWeather();

  // Un link del sito con una ricerca («/it?zone=…») apre la home: la ricerca si passa ai
  // risultati una volta sola, e la home torna pulita.
  const incoming = parseSearchQuery(params, today);
  const incomingHref = hasSearch(incoming) ? searchHref(incoming) : null;
  useEffect(() => {
    // Da un link a freddo la navigazione non è ancora montata (gli effetti dei figli girano prima
    // di quelli del contenitore): si aspetta la fine del giro.
    if (!incomingHref || !ready) return undefined;
    let current = true;
    void Promise.resolve().then(() => {
      if (!current) return;
      router.setParams({ zone: undefined, checkIn: undefined, checkOut: undefined, guests: undefined });
      router.push(incomingHref);
    });
    return () => {
      current = false;
    };
  }, [incomingHref, ready, router]);

  const properties = catalogue.status === 'ready' ? catalogue.data : [];

  return (
    <Screen testID="route:(tabs)/index" edges={TAB_EDGES} scroll>
      <View style={styles.top}>
        <View style={styles.search}>
          <SearchPill query={{}} onPress={() => setSearching(true)} />
        </View>
        <View style={styles.weather}>
          <WeatherChip state={weather} />
        </View>
      </View>
      <MegaMenu />
      <FeaturedEventsSection />
      <DiscoverSection />

      <HouseGrid
        loading={catalogue.status === 'loading'}
        properties={properties}
        onDate={today}
        onOpen={(property) => router.push(casaHref(property.id))}
      />
      {catalogue.status === 'error' ? <ErrorState error={catalogue.error} onRetry={catalogue.retry} /> : null}
      {catalogue.status === 'ready' && properties.length === 0 ? <EmptyState title={explore('noResultsTitle')} /> : null}
      <WeatherCredit state={weather} />

      {searching ? (
        <SearchSheet
          initial={{}}
          today={today}
          zones={zonesOf(properties)}
          onClose={() => setSearching(false)}
          onSubmit={(query) => {
            setSearching(false);
            router.push(searchHref(query));
          }}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Ricerca e meteo sulla stessa riga; con i caratteri grandi il meteo va a capo, a destra.
  top: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: spacing.sm, rowGap: spacing.xs },
  search: { flexGrow: 1, flexShrink: 1, flexBasis: 200 },
  weather: { marginLeft: 'auto' },
});
