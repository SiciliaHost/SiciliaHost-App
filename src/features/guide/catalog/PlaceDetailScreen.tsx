// La pagina di un luogo: foto con credito, scheda pratica (orari, indicazioni, azioni), tempo di
// visita, luoghi vicini, percorsi che lo toccano e la fonte. I luoghi che un mondo della Guida
// già descrive (musei, mercati) mostrano la scheda di quel mondo: un dato, una sola casa.
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { useLanguage } from '@/i18n';
import { colors, spacing } from '@/theme';
import { AppText, Button, EmptyState, Icon, PressableScale } from '@/ui';

import { PlaceCard } from '../components/PlaceCard';
import { GuideShell } from '../components/GuideShell';
import { GuideSection } from '../components/GuideWorld';
import { distanceLabel } from '../geo';
import { pickText } from '../localized';
import type { GuidePlace } from '../model';
import { routesWithPlace } from '../routes/data';
import { useGuideActions } from '../useGuideActions';
import { useGuideT } from '../useT';
import { MARKET_BY_ID } from '../worlds/cibo/data';
import { MarketCard } from '../worlds/cibo/MarketCard';
import { MUSEUM_BY_ID } from '../worlds/musei/data';
import { MuseumCard } from '../worlds/musei/MuseumCard';
import { Tag } from '../worlds/musei/Tag';
import { useNow } from '../worlds/musei/useNow';

import { CATALOG, catalogPlace, placeHref } from './data';
import { nearbyPlaces } from './logic';
import { PhotoCredit, PlacePhotoView } from './PlacePhoto';
import { PlaceRow } from './PlaceRow';
import type { CatalogPlace } from './types';
import { formatDuration, walkMinutes } from './walking';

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
  const wikipediaLabel = t('detail.wikipedia');

  return (
    <GuideShell testID="route:guida/luogo/[id]" sourcesNote={false}>
      <View style={styles.hero}>
        <PlacePhotoView photo={place.photo} name={place.name} size="hero" testID="place-photo" />
        {place.photo ? <PhotoCredit photo={place.photo} testID="place-photo-credit" /> : null}
      </View>

      {museum ? (
        <MuseumCard place={museum} now={now} />
      ) : market ? (
        <MarketCard market={market} now={now} />
      ) : (
        <PlaceCard place={toGuidePlace(place)} now={now} testID="place-card">
          <View style={styles.tags}>
            <Tag label={t(`cat.${place.category}`)} />
            {place.tags.slice(0, 4).map((tag) => (
              <Tag key={tag} label={t(`tag.${tag}`)} />
            ))}
          </View>
          <AppText>{pickText(place.summary, language)}</AppText>
          {!place.hours && !place.schedule ? (
            <AppText variant="small" color="ombra70" testID="place-hours-unknown">
              {place.officialUrl ? t('detail.hoursOfficial') : t('detail.hoursUnknown')}
            </AppText>
          ) : null}
        </PlaceCard>
      )}

      <View style={styles.visit} testID="place-visit">
        <Icon name="clock" size={18} />
        <AppText variant="small" style={styles.grow}>
          {t('detail.visit', { duration: formatDuration(place.visitMinutes) })}
        </AppText>
      </View>
      <AppText variant="caption" color="ombra70">
        {t('detail.visitNote')}
      </AppText>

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
        <Button variant="link" label={wikipediaLabel} accessibilityHint={t('detail.wikipediaHint')} onPress={() => openLink(place.wikipedia)} testID="place-wikipedia" />
        <AppText variant="caption" color="ombra45">
          {t('detail.coordinates', { source: 'Wikidata' })}
        </AppText>
      </View>
    </GuideShell>
  );
}

const styles = StyleSheet.create({
  hero: { gap: spacing.xs },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  visit: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  grow: { flex: 1 },
  nearbyItem: { gap: spacing.xs },
  routeLink: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 48, borderBottomWidth: 1, borderColor: colors.ombra12, paddingVertical: spacing.sm },
  sources: { gap: 2 },
});
