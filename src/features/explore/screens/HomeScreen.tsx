// La scheda «Esplora»: solo strumenti per chi visita Palermo. La ricerca di un luogo con il meteo
// ridotto a icona e gradi, il megamenù (Palermo, Eventi, Soggiorni, Profilo), le porte a Luoghi,
// Percorsi e «La tua giornata», gli eventi in primo piano ed Esplora Palermo. Le case non stanno qui:
// sono nella scheda «Soggiorni» (`/soggiorni`).
import { useLocalSearchParams, useRootNavigationState, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { GuideShortcuts } from '@/features/guide';
import { todayInRome } from '@/site/stay';
import { spacing } from '@/theme';
import { Screen, TAB_EDGES } from '@/ui';

import { DiscoverSection } from '../components/DiscoverSection';
import { FeaturedEventsSection } from '../components/FeaturedEventsSection';
import { MegaMenu } from '../components/MegaMenu';
import { PlaceSearchPill } from '../components/PlaceSearchPill';
import { WeatherChip, WeatherCredit } from '../components/WeatherChip';
import { searchHref } from '../links';
import { hasSearch, parseSearchQuery } from '../params';
import { useWeather } from '../weather/useWeather';

export function HomeScreen() {
  const router = useRouter();
  const ready = !!useRootNavigationState()?.key;
  const params = useLocalSearchParams();
  const weather = useWeather();

  // Un link del sito con una ricerca («/it?zone=…») apre la home: la ricerca si passa ai
  // risultati una volta sola, e la home torna pulita.
  const incoming = parseSearchQuery(params, todayInRome());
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

  return (
    <Screen testID="route:(tabs)/index" edges={TAB_EDGES} scroll>
      <View style={styles.top}>
        <View style={styles.search}>
          <PlaceSearchPill />
        </View>
        <View style={styles.weather}>
          <WeatherChip state={weather} />
        </View>
      </View>
      <MegaMenu />
      <GuideShortcuts />
      <FeaturedEventsSection />
      <DiscoverSection />
      <WeatherCredit state={weather} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Ricerca e meteo sulla stessa riga; con i caratteri grandi il meteo va a capo, a destra.
  top: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: spacing.sm, rowGap: spacing.xs },
  search: { flexGrow: 1, flexShrink: 1, flexBasis: 200 },
  weather: { marginLeft: 'auto' },
});
