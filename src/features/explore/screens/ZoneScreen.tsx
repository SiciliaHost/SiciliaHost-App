// Le case di una zona (siciliahost.com/…/case-vacanza/<zona>). La zona esiste finché almeno una
// casa pubblicata ci sta dentro.
import { useLocalSearchParams, useRouter } from 'expo-router';

import { todayInRome } from '@/site/stay';
import { zonePlace } from '@/site/zones';
import { AppText, EmptyState, ErrorState, Header, LoadingState, Screen } from '@/ui';

import { SectionTitle } from '../components/Controls';
import { PropertyCard } from '../components/PropertyCard';
import { ZoneLinks } from '../components/ZoneLinks';
import { useCatalogue } from '../data';
import { useT } from '../i18n';
import { casaHref, zonaHref } from '../links';
import { firstParam } from '../params';
import { findZone, relatedZones } from '../zonePages';

export function ZoneScreen() {
  const router = useRouter();
  const slug = firstParam(useLocalSearchParams<{ slug: string }>().slug) ?? '';
  const today = todayInRome();
  const catalogue = useCatalogue();
  const route = useT('app.core.routes');
  const zones = useT('app.explore.zones');
  const home = useT('home');
  const honesty = useT('priceHonesty');

  const found = catalogue.status === 'ready' ? findZone(catalogue.data, slug) : null;
  const place = found ? zonePlace(found.zone.parts) : '';

  return (
    <Screen testID="route:zona/[slug]" header={<Header title={place || route('zone')} />} scroll>
      {catalogue.status === 'loading' ? <LoadingState rows={2} /> : null}
      {catalogue.status === 'error' ? <ErrorState error={catalogue.error} onRetry={catalogue.retry} /> : null}
      {catalogue.status === 'ready' && !found ? (
        <EmptyState
          title={zones('notFoundTitle')}
          body={zones('notFoundBody')}
          actionLabel={home('noResultsAction')}
          onAction={() => router.replace('/')}
        />
      ) : null}
      {found ? (
        <>
          <AppText variant="title" accessibilityRole="header">
            {zones('fallbackTitle', { place })}
          </AppText>
          <AppText color="ombra70">{zones('fallbackIntro', { place })}</AppText>
          <AppText variant="small" color="ombra45">
            {honesty('short')}
          </AppText>
          <SectionTitle title={zones('housesHeading')}>
            <AppText variant="small" color="ombra70">
              {home('resultsCount', { count: found.properties.length })}
            </AppText>
          </SectionTitle>
          {found.properties.map((property) => (
            <PropertyCard key={property.id} property={property} onDate={today} onPress={() => router.push(casaHref(property.id))} />
          ))}
          <ZoneLinks
            zones={relatedZones(found.zones, found.zone)}
            title={zones('otherZones')}
            onPress={(next) => router.push(zonaHref(next))}
          />
        </>
      ) : null}
    </Screen>
  );
}
