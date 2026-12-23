// La pagina di un luogo: galleria con i crediti, scheda pratica (orari, indicazioni, azioni), tempo
// di visita, luoghi vicini, percorsi che lo toccano e la fonte. I luoghi che un mondo della Guida
// già descrive (musei, mercati, spiagge, gite) mostrano i dati di quel mondo: un dato, una sola casa.
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { useLanguage } from '@/i18n';
import { colors, spacing } from '@/theme';
import { AppText, Button, EmptyState, Icon, PhotoGallery, PressableScale } from '@/ui';

import { PlaceCard } from '../components/PlaceCard';
import { GuideShell } from '../components/GuideShell';
import { GuideSection } from '../components/GuideWorld';
import { CurrentPlaceProvider } from '../components/PlaceLink';
import { distanceLabel } from '../geo';
import { pickText } from '../localized';
import type { GuidePlace } from '../model';
import { routesWithPlace } from '../routes/data';
import { useGuideActions } from '../useGuideActions';
import { useGuideT } from '../useT';
import { MARKET_BY_ID } from '../worlds/cibo/data';
import { tripById } from '../worlds/gite/data';
import { MarketCard } from '../worlds/cibo/MarketCard';
import { MUSEUM_BY_ID } from '../worlds/musei/data';
import { MuseumCard } from '../worlds/musei/MuseumCard';
import { Tag } from '../worlds/musei/Tag';
import { useNow } from '../worlds/musei/useNow';
import { beachById } from '../worlds/spiagge/data';
import { hostOf } from '../worlds/spiagge/ui/format';

import { CATALOG, catalogPlace, placeHref } from './data';
import { galleryPhotos } from './gallery';
import { nearbyPlaces } from './logic';
import { PlaceRow } from './PlaceRow';
import type { CatalogPlace } from './types';
import { formatDuration, walkMinutes } from './walking';
import { WorldPlaceCard } from './WorldPlaceCard';

const toGuidePlace = (place: CatalogPlace): GuidePlace => ({
  id: place.id,
  name: place.name,
  zone: place.zone,
  coordinates: place.coordinates,
  address: place.address,
  hours: place.hours,
  officialUrl: place.officialUrl,
  source: place.source,
  verifiedAt: place.verifiedAt,
});

export function PlaceDetailScreen({ id: fixedId, now: fixedNow }: { id?: string; now?: Date }) {
  const params = useLocalSearchParams<{ id?: string }>();
  const id = fixedId ?? (typeof params.id === 'string' ? params.id : undefined);
  const place = id ? catalogPlace(id) : undefined;
  const t = useGuideT('catalog');
  const router = useRouter();
  const { language } = useLanguage();
  const { openLink } = useGuideActions();
  const now = useNow(60_000, fixedNow);

  if (!place) {
    return (
      <GuideShell testID="route:guida/luogo/[id]" sourcesNote={false}>
        <EmptyState title={t('detail.notFound')} body={t('detail.notFoundBody')} actionLabel={t('detail.backToCatalog')} onAction={() => router.replace('/guida/luoghi')} />
      </GuideShell>
    );
  }

  const nearby = nearbyPlaces(place, CATALOG);
  const routes = routesWithPlace(place.id);
  const museum = place.ref === 'musei' ? MUSEUM_BY_ID[place.id] : undefined;
  const market = place.ref === 'cibo' ? MARKET_BY_ID[place.id] : undefined;
  const beach = beachById(place.id);
  const trip = tripById(place.id);
  const inCity = CATALOG.some((other) => other.id === place.id);
  const photos = galleryPhotos([place.photo, ...place.gallery]);
  // Un punto scritto a mano non viene dalla fonte indicata: meglio non attribuirglielo.
  const manualPoint = Boolean(beach?.coordManual || trip?.coordManual);
  // Il punto mostrato è quello del mondo, quando c'è: la fonte è la sua.
  const pointSource = beach?.coordSource.url ?? trip?.coordSource.url ?? place.coordinatesSource;
  const coordinatesFrom = pointSource.includes('wikidata.org') ? 'Wikidata' : hostOf(pointSource);
  const labels = (
    <View style={styles.tags}>
      <Tag label={t(`cat.${place.category}`)} />
      {place.tags.slice(0, 4).map((tag) => (
        <Tag key={tag} label={t(`tag.${tag}`)} />
      ))}
    </View>
  );
  const summary = <AppText>{pickText(place.summary, language)}</AppText>;
  const hoursUnknown =
    !place.hours && !place.schedule ? (
      <AppText variant="small" color="ombra70" testID="place-hours-unknown">
        {place.officialUrl ? t('detail.hoursOfficial') : t('detail.hoursUnknown')}
      </AppText>
    ) : null;

  return (
    <CurrentPlaceProvider id={place.id}>
      <GuideShell testID="route:guida/luogo/[id]" sourcesNote={false}>
        {photos.length > 0 ? <PhotoGallery key={place.id} photos={photos} name={place.name} onOpenLink={openLink} testID="place-gallery" /> : null}

        {museum ? (
          <MuseumCard place={museum} now={now} />
        ) : market ? (
          <MarketCard market={market} now={now} />
        ) : beach || trip ? (
          <WorldPlaceCard beach={beach} trip={trip} now={now} described={inCity}>
            {labels}
            {inCity ? summary : null}
            {inCity ? hoursUnknown : null}
          </WorldPlaceCard>
        ) : (
          <PlaceCard place={toGuidePlace(place)} now={now} testID="place-card">
            {labels}
            {summary}
            {hoursUnknown}
          </PlaceCard>
        )}

        {inCity ? (
          <View style={styles.visitBlock}>
            <View style={styles.visit} testID="place-visit">
              <Icon name="clock" size={18} />
              <AppText variant="small" style={styles.grow}>
                {t('detail.visit', { duration: formatDuration(place.visitMinutes) })}
              </AppText>
            </View>
            <AppText variant="caption" color="ombra70">
              {t('detail.visitNote')}
            </AppText>
          </View>
        ) : null}

        {nearby.length > 0 ? (
          <GuideSection title={t('detail.nearby')} description={t('detail.nearbyNote')} testID="place-nearby">
            {nearby.map(({ place: other, km }) => (
              <View key={other.id} style={styles.nearbyItem}>
                <PlaceRow place={other} now={now} onPress={() => router.push(placeHref(other.id))} testID={`nearby:${other.id}`} />
                <AppText variant="caption" color="ombra70">
                  {t('detail.away', { distance: distanceLabel(other.coordinates, { kind: 'center', coordinates: place.coordinates }, language), minutes: walkMinutes(place.coordinates, other.coordinates) })}
                </AppText>
              </View>
            ))}
          </GuideSection>
        ) : null}

        {routes.length > 0 ? (
          <GuideSection title={t('detail.inRoutes')} testID="place-routes">
            {routes.map((route) => (
              <PressableScale
                key={route.id}
                accessibilityRole="button"
                accessibilityLabel={pickText(route.title, language)}
                onPress={() => router.push({ pathname: '/guida/percorsi/[id]', params: { id: route.id } })}
                style={styles.routeLink}
                testID={`place-route:${route.id}`}
              >
                <AppText variant="bodyStrong" style={styles.grow}>
                  {pickText(route.title, language)}
                </AppText>
                <Icon name="forward" size={20} />
              </PressableScale>
            ))}
          </GuideSection>
        ) : null}

        <View style={styles.sources}>
          <Button variant="link" label={t('detail.wikipedia')} accessibilityHint={t('detail.wikipediaHint')} onPress={() => openLink(place.wikipedia)} testID="place-wikipedia" />
          {manualPoint ? null : (
            <AppText variant="caption" color="ombra45">
              {t('detail.coordinates', { source: coordinatesFrom })}
            </AppText>
          )}
        </View>
      </GuideShell>
    </CurrentPlaceProvider>
  );
}

const styles = StyleSheet.create({
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  visitBlock: { gap: spacing.xs },
  visit: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  grow: { flex: 1 },
  nearbyItem: { gap: spacing.xs },
  routeLink: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 48, borderBottomWidth: 1, borderColor: colors.ombra12, paddingVertical: spacing.sm },
  sources: { gap: 2 },
});
