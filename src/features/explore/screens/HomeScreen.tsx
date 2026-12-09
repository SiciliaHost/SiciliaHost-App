// La scheda «Esplora»: ricerca a pillola con il meteo ridotto a icona e gradi, il megamenù (Eventi e
// Soggiorni) e le case in colonne. Niente titolo né testi da sito: le case sono il primo schermo. La
// Guida di Palermo è la scheda «Palermo»; gli eventi in evidenza stanno nella scheda Eventi.
import { useLocalSearchParams, useRootNavigationState, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslations } from 'use-intl';

import { radius, spacing } from '@/theme';
import { todayInRome } from '@/site/stay';
import { EmptyState, ErrorState, Screen, Skeleton, TAB_EDGES } from '@/ui';

import { MegaMenu } from '../components/MegaMenu';
import { PropertyCard } from '../components/PropertyCard';
import { SearchPill } from '../components/SearchPill';
import { SearchSheet } from '../components/SearchSheet';
import { zonesOf } from '../components/CatalogueSearchSheet';
import { WeatherChip, WeatherCredit } from '../components/WeatherChip';
import { useCatalogue } from '../data';
import { columnWidth, HOME_GAP, HOME_ROW_GAP, houseColumns } from '../homeLayout';
import { useT } from '../i18n';
import { casaHref, searchHref } from '../links';
import { hasSearch, parseSearchQuery } from '../params';
import { useWeather } from '../weather/useWeather';

// Le case che si vedono mentre carica: due file.
const SKELETONS = 4;

export function HomeScreen() {
  const router = useRouter();
  const ready = !!useRootNavigationState()?.key;
  const params = useLocalSearchParams();
  const today = todayInRome();
  const catalogue = useCatalogue();
  const [searching, setSearching] = useState(false);
  const explore = useT('app.explore.search');
  const window = useWindowDimensions();
  const weather = useWeather();
  const [measured, setMeasured] = useState(0);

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
  // Colonne dalla larghezza vera del contenitore (anche su un pannello del Fold): una sola con i
  // caratteri grandi o su uno schermo stretto, mai nomi tagliati.
  const available = measured || window.width - spacing.gutter * 2;
  const columns = houseColumns(available, window.fontScale, window.width);
  const width = columnWidth(available, columns);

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

      <View testID="home-houses" style={styles.grid} onLayout={(event) => setMeasured(Math.floor(event.nativeEvent.layout.width))}>
        {catalogue.status === 'loading' ? <HouseSkeletons width={width} /> : null}
        {properties.map((property) => (
          <View key={property.id} testID={`home-house:${property.id}`} style={{ width }}>
            <PropertyCard tile property={property} onDate={today} onPress={() => router.push(casaHref(property.id))} />
          </View>
        ))}
      </View>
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

function HouseSkeletons({ width }: { width: number }) {
  const t = useTranslations('app.core.common' as never) as (key: string) => string;
  return (
    <>
      {Array.from({ length: SKELETONS }, (_, index) => (
        <View
          key={index}
          accessible={index === 0}
          accessibilityRole={index === 0 ? 'progressbar' : undefined}
          accessibilityLabel={index === 0 ? t('loading') : undefined}
          importantForAccessibility={index === 0 ? undefined : 'no-hide-descendants'}
          style={[styles.skeleton, { width }]}
        >
          <Skeleton aspectRatio={4 / 3} round={radius.soft} />
          <Skeleton width="70%" height={18} />
          <Skeleton width="45%" height={14} />
        </View>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  // Ricerca e meteo sulla stessa riga; con i caratteri grandi il meteo va a capo, a destra.
  top: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: spacing.sm, rowGap: spacing.xs },
  search: { flexGrow: 1, flexShrink: 1, flexBasis: 200 },
  weather: { marginLeft: 'auto' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: HOME_GAP, rowGap: HOME_ROW_GAP, marginTop: spacing.sm },
  skeleton: { gap: spacing.sm },
});
