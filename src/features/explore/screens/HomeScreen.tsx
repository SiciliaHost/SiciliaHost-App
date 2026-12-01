// La scheda «Esplora»: ricerca a pillola, le case, «Case per zona» e perché prenotare qui. Senza
// intestazione, come tutte le schede principali: le case stanno nel primo schermo.
import { useLocalSearchParams, useRootNavigationState, useRouter } from 'expo-router';
import { Fragment, useEffect, useState } from 'react';

import { GuideTiles } from '@/features/guide';
import { buildZones } from '@/site/zones';
import { todayInRome } from '@/site/stay';
import { AppText, EmptyState, ErrorState, LoadingState, Screen, TAB_EDGES } from '@/ui';

import { DiscoverSection } from '../components/DiscoverSection';
import { FeaturedEventsSection } from '../components/FeaturedEventsSection';
import { PropertyCard } from '../components/PropertyCard';
import { SearchPill } from '../components/SearchPill';
import { SearchSheet } from '../components/SearchSheet';
import { zonesOf } from '../components/CatalogueSearchSheet';
import { WeatherStrip } from '../components/WeatherStrip';
import { WhyBookHere } from '../components/WhyBookHere';
import { ZoneLinks } from '../components/ZoneLinks';
import { useCatalogue } from '../data';
import { useZoneTexts } from '../useZoneTexts';
import { useT } from '../i18n';
import { casaHref, searchHref, zonaHref } from '../links';
import { hasSearch, parseSearchQuery } from '../params';

// La Guida di Palermo e gli eventi in primo piano stanno dopo le prime due case: il primo schermo è
// della ricerca e delle case, e a una scorrita l'ospite trova cosa fare e cosa succede in città.
const EVENTS_AFTER = 2;

export function HomeScreen() {
  const router = useRouter();
  const ready = !!useRootNavigationState()?.key;
  const params = useLocalSearchParams();
  const today = todayInRome();
  const catalogue = useCatalogue();
  const [searching, setSearching] = useState(false);
  const home = useT('home');
  const explore = useT('app.explore.search');
  const texts = useZoneTexts();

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
      <AppText variant="title" accessibilityRole="header">
        {home('title')}
      </AppText>
      <SearchPill query={{}} onPress={() => setSearching(true)} />
      <WeatherStrip />

      {catalogue.status === 'loading' ? <LoadingState rows={2} /> : null}
      {catalogue.status === 'error' ? <ErrorState error={catalogue.error} onRetry={catalogue.retry} /> : null}
      {catalogue.status === 'ready' && properties.length === 0 ? <EmptyState title={explore('noResultsTitle')} /> : null}
      {properties.length > 0 ? (
        <>
          <AppText variant="small" color="ombra70">
            {home('resultsCount', { count: properties.length })}
          </AppText>
          {properties.map((property, index) => (
            <Fragment key={property.id}>
              <PropertyCard property={property} onDate={today} onPress={() => router.push(casaHref(property.id))} />
              {index === EVENTS_AFTER - 1 || (index === properties.length - 1 && properties.length < EVENTS_AFTER) ? (
                <>
                  <DiscoverSection>
                    <GuideTiles />
                  </DiscoverSection>
                  <FeaturedEventsSection />
                </>
              ) : null}
            </Fragment>
          ))}
          <ZoneLinks
            zones={buildZones(properties)}
            title={texts.text('browseTitle')}
            intro={texts.text('browseIntro')}
            label={texts.label}
            onPress={(slug) => router.push(zonaHref(slug))}
          />
          <WhyBookHere />
        </>
      ) : null}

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
