// La mappa di un luogo dentro l'app (/mappa): il luogo, dove si è, quanto dista, i mezzi. Google Maps
// resta in fondo come link, per la navigazione vocale. La posizione si chiede solo al tocco, dopo la
// spiegazione, e resta sul telefono: qui non la si manda a nessun server nostro.
import { useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { Alert, AppState, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useTranslations } from 'use-intl';

import { ALL_PLACES } from '@/features/guide/catalog/data';
import { PlaceLink } from '@/features/guide/components/PlaceLink';
import { formatDuration, walkMinutes } from '@/features/guide/catalog/walking';
import { distanceKm, formatDistance } from '@/features/guide/geo';
import { openUrl } from '@/features/guide/links';
import { isInAmatArea } from '@/features/guide/transitZone';
import { TransitButton } from '@/features/transit';
import { parseRouteParams } from '@/features/transit/logic';
import { useOrigin } from '@/features/transit/useOrigin';
import { isInWalkArea } from '@/features/walk/engine';
import { StartWalkButton } from '@/features/walk/screen/StartWalkButton';
import { useWalkT } from '@/features/walk/screen/useWalkT';
import { useLanguage } from '@/i18n';
import { spacing } from '@/theme';
import { AppText, Button, EmptyState, Header, Icon, MapView, Screen, type LatLng } from '@/ui';

import { googleMapsUrl, type MapPlace } from './href';

type Translate = (key: string, values?: Record<string, string | number>) => string;
const useMapT = () => useTranslations('app.map' as never) as unknown as Translate;

/** Oltre quest'ora e mezza a piedi la stima non serve a nessuno: resta la distanza. */
const WALKABLE_MINUTES = 90;

export function PlaceMapScreen() {
  const t = useMapT();
  const params = useLocalSearchParams();
  const { destination } = parseRouteParams(params);
  const address = (Array.isArray(params.address) ? params.address[0] : params.address)?.trim();

  if (!destination) {
    return (
      <Screen testID="route:mappa" header={<Header title={t('title')} />}>
        <EmptyState title={t('missing.title')} body={t('missing.body')} />
      </Screen>
    );
  }
  return <PlaceMap place={{ ...destination, name: destination.name || t('title'), address }} />;
}

function PlaceMap({ place }: { place: MapPlace }) {
  const t = useMapT();
  const { height } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const origin = useOrigin();
  const { state } = origin;
  const me = state.status === 'ready' ? state.origin.point : null;
  // Se è un luogo della guida, il suo nome porta alla scheda (qui e in /cammina).
  const id = ALL_PLACES.find((p) => p.coordinates.lat === place.lat && p.coordinates.lng === place.lng)?.id;

  const openGoogle = () =>
    void openUrl(googleMapsUrl(place)).then((opened) => {
      if (!opened) Alert.alert(t('openFailed'));
    });

  return (
    <Screen testID="route:mappa" flush header={<Header title={place.name} />} contentStyle={styles.screen}>
      <MapView
        mode="place"
        place={{ name: place.name, lat: place.lat, lng: place.lng }}
        me={me ? { ...me, label: t('you'), animate: !reduceMotion } : null}
        accessibilityLabel={t('mapLabel', { name: place.name })}
        style={styles.map}
      />
      {/* Con i caratteri grandi il pannello scorre e la mappa non scende sotto la metà dello schermo. */}
      <ScrollView style={[styles.panel, { maxHeight: Math.round(height * 0.45) }]} contentContainerStyle={styles.panelContent} testID="place-map-panel">
        {id ? <PlaceLink id={id} variant="bodyStrong" testID="place-map-link" /> : null}
        {place.address ? (
          <AppText selectable color="ombra70">
            {place.address}
          </AppText>
        ) : null}
        <Position place={place} me={me} origin={origin} />
        <Walk place={place} id={id} />
        {isInAmatArea(place) ? <TransitButton testID="place-map-transit" destination={{ name: place.name, lat: place.lat, lng: place.lng }} /> : null}
        <Button variant="link" label={t('google')} accessibilityHint={t('googleHint')} onPress={openGoogle} testID="place-map-google" />
      </ScrollView>
    </Screen>
  );
}

/** «Portami lì»: la guida a piedi, solo dentro la zona coperta. */
function Walk({ place, id = 'mappa' }: { place: MapPlace; id?: string }) {
  const w = useWalkT();
  if (!isInWalkArea(place)) {
    return (
      <AppText variant="small" color="ombra70" testID="place-map-walk-area">
        {w('start.areaOnly')}
      </AppText>
    );
  }
  return <StartWalkButton kind="place" stops={[{ id, name: place.name, lat: place.lat, lng: place.lng }]} label={w('start.place')} testID="place-map-walk" />;
}

function Position({ place, me, origin }: { place: LatLng; me: LatLng | null; origin: ReturnType<typeof useOrigin> }) {
  const t = useMapT();
  const { language } = useLanguage();
  const { state, allow, retry, openSettings } = origin;
  const needsSettings = (state.status === 'denied' && state.blocked) || (state.status === 'failed' && state.reason === 'services-off');

  // Di ritorno dalle Impostazioni si rilegge il permesso da soli.
  useEffect(() => {
    if (!needsSettings) return;
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') void retry();
    });
    return () => subscription.remove();
  }, [needsSettings, retry]);

  if (me) {
    const minutes = walkMinutes(me, place);
    return (
      <View style={styles.row}>
        <Icon name="pin" size={20} />
        <View style={styles.grow} accessible accessibilityLiveRegion="polite" testID="place-map-distance">
          <AppText variant="bodyStrong">{t('distance', { distance: formatDistance(distanceKm(me, place), language) })}</AppText>
          {minutes <= WALKABLE_MINUTES ? (
            <AppText variant="small" color="ombra70">
              {t('walk', { duration: formatDuration(Math.max(1, minutes)) })}
            </AppText>
          ) : null}
        </View>
        <Button variant="link" label={t('refresh')} accessibilityHint={t('refreshHint')} onPress={() => void retry()} testID="place-map-refresh" />
      </View>
    );
  }

  if (state.status === 'checking' || state.status === 'locating' || state.status === 'ready') {
    return (
      <AppText color="ombra70" accessibilityLiveRegion="polite">
        {t('locating')}
      </AppText>
    );
  }

  const message = state.status === 'explain' ? t('explain') : state.status === 'denied' ? t(state.blocked ? 'blocked' : 'denied') : t(`failed.${state.reason}`);
  return (
    <View style={styles.group}>
      <AppText variant="small" color="ombra70" accessibilityLiveRegion="polite">
        {message}
      </AppText>
      {needsSettings ? (
        <Button variant="secondary" label={t('settings')} onPress={openSettings} testID="place-map-settings" />
      ) : (
        <Button
          variant="secondary"
          label={state.status === 'failed' ? t('retry') : t('showMe')}
          icon={<Icon name="pin" size={20} />}
          onPress={() => void (state.status === 'failed' ? retry() : allow())}
          testID="place-map-locate"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { gap: 0, paddingTop: 0, paddingBottom: 0 },
  map: { flex: 1, aspectRatio: undefined, borderRadius: 0 },
  panel: { flexGrow: 0 },
  panelContent: { paddingHorizontal: spacing.gutter, paddingVertical: spacing.lg, gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  grow: { flex: 1 },
  group: { gap: spacing.md },
});
