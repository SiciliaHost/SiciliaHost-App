// «Prossima partenza» AMAT verso una meta: posizione (con spiegazione prima del permesso),
// elenco per linea con i prossimi due orari, mappa animata al tocco. Se gli orari non ci sono
// o non sono aggiornati, il ripiego è «Come arrivare» nelle Mappe del telefono.
import { useEffect, useMemo, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { toApiError } from '@/api/errors';
import { colors, spacing } from '@/theme';
import { AppText, Button, Card, ErrorState, Icon, LoadingState } from '@/ui';

import { DepartureCard } from './components/DepartureCard';
import { NearestStopCard } from './components/NearestStopCard';
import { OriginChooser } from './components/OriginChooser';
import { PickSheet, RouteSheet } from './components/MapSheets';
import { openTransitDirections } from './links';
import { feedUnusable, nearestStop, shownOptions, usableOptions } from './logic';
import { buildRouteMap } from './present';
import type { Departure, DepartureOption, Destination, Origin } from './types';
import { CENTER_POINT, useOrigin } from './useOrigin';
import { useDepartures } from './useDepartures';
import { useNow } from './useNow';
import { useTransitT } from './useT';

export interface NextDeparturesProps {
  destination: Destination;
  /** La casa della prenotazione, solo se si conosce il punto esatto (Guest Hub): offre «Da {casa}». */
  home?: Destination | null;
  testID?: string;
}

interface Selection {
  option: DepartureOption;
  departure: Departure;
}

export function NextDepartures({ destination, home, testID = 'next-departures' }: NextDeparturesProps) {
  const t = useTransitT();
  const { state, allow, retry, choose, openSettings } = useOrigin();
  const [choosing, setChoosing] = useState(false);
  const [picking, setPicking] = useState(false);
  const name = destination.name || t('destinationFallback');

  const chooseCenter = () => {
    choose('center', CENTER_POINT);
    setChoosing(false);
  };
  const chooseHome = home
    ? () => {
        choose('home', home);
        setChoosing(false);
      }
    : undefined;
  const chooser = (onGps?: () => void) => (
    <OriginChooser onGps={onGps} onCenter={chooseCenter} home={home} onHome={chooseHome} onPick={() => setPicking(true)} />
  );

  let body;
  switch (state.status) {
    case 'checking':
    case 'locating':
      body = (
        <View style={styles.group} accessibilityLiveRegion="polite">
          <AppText color="ombra70">{t('permission.locating')}</AppText>
          <LoadingState rows={2} />
        </View>
      );
      break;
    case 'explain':
      body = (
        <View style={styles.group}>
          <Card style={styles.explain}>
            <Icon name="pin" size={28} />
            <AppText variant="headline" accessibilityRole="header">
              {t('permission.title')}
            </AppText>
            <AppText color="ombra70">{t('permission.body')}</AppText>
            <Button label={t('permission.allow')} onPress={() => void allow()} testID="permission-allow" />
          </Card>
          {chooser()}
        </View>
      );
      break;
    case 'denied':
    case 'failed': {
      const message =
        state.status === 'failed'
          ? t(`permission.${state.reason === 'services-off' ? 'servicesOff' : state.reason}`)
          : t(state.blocked ? 'permission.blocked' : 'permission.denied');
      const canSettings = state.status === 'denied' ? state.blocked : state.reason === 'services-off';
      body = (
        <View style={styles.group}>
          <Card style={styles.explain}>
            <AppText variant="headline" accessibilityRole="header">
              {t('permission.deniedTitle')}
            </AppText>
            <AppText color="ombra70" accessibilityLiveRegion="polite">
              {message}
            </AppText>
            {canSettings ? <Button variant="secondary" label={t('permission.settings')} onPress={openSettings} testID="permission-settings" /> : null}
            <Button variant="secondary" label={t('permission.retry')} onPress={() => void retry()} testID="permission-retry" />
          </Card>
          {chooser()}
        </View>
      );
      break;
    }
    case 'ready': {
      const { origin } = state;
      body = (
        <View style={styles.group}>
          <View style={styles.fromRow}>
            <AppText style={styles.fromText} color="ombra70">
              {`${t('from.label')}: `}
              <AppText variant="bodyStrong">{originLabel(origin, home, t)}</AppText>
            </AppText>
            <Button variant="link" label={t('from.change')} onPress={() => setChoosing((open) => !open)} accessibilityHint={t('origin.title')} testID="origin-change" />
          </View>
          {choosing ? chooser(origin.kind === 'gps' ? undefined : () => void retry().then(() => setChoosing(false))) : null}
          <DepartureList origin={origin} destination={destination} home={home} onChangeOrigin={() => setChoosing(true)} />
        </View>
      );
      break;
    }
  }

  return (
    <View style={styles.root} testID={testID}>
      <AppText variant="headline" accessibilityRole="header">
        {t('to', { name })}
      </AppText>
      {body}
      {picking ? (
        <PickSheet
          center={state.status === 'ready' ? state.origin.point : CENTER_POINT}
          onClose={() => setPicking(false)}
          onConfirm={(point) => {
            choose('picked', point);
            setPicking(false);
            setChoosing(false);
          }}
        />
      ) : null}
    </View>
  );
}

function originLabel(origin: Origin, home: Destination | null | undefined, t: ReturnType<typeof useTransitT>): string {
  switch (origin.kind) {
    case 'gps':
      return t('from.gps');
    case 'center':
      return t('from.center');
    case 'home':
      return home?.name ? t('from.homeNamed', { name: home.name }) : t('from.home');
    default:
      return t('from.picked');
  }
}

interface DepartureListProps {
  origin: Origin;
  destination: Destination;
  home?: Destination | null;
  onChangeOrigin: () => void;
}

function DepartureList({ origin, destination, home, onChangeOrigin }: DepartureListProps) {
  const t = useTransitT();
  const now = useNow();
  const reduceMotion = useReducedMotion();
  const { state, retry, refreshIfStale } = useDepartures(origin.point, destination);
  const [selected, setSelected] = useState<Selection | null>(null);
  const data = state.status === 'ready' ? state.data : null;
  const usable = useMemo(() => (data ? usableOptions(data, now) : []), [data, now]);
  const shown = useMemo(() => shownOptions(usable, now), [usable, now]);

  // Le partenze mostrate passano: quando non ne resta nessuna (o l'app torna in primo piano) si
  // ricarica, ma mai più di una volta al minuto (limite del backend).
  useEffect(() => {
    if (usable.length > 0 && shown.length === 0) refreshIfStale();
  }, [usable.length, shown.length, now, refreshIfStale]);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') refreshIfStale();
    });
    return () => subscription.remove();
  }, [refreshIfStale]);

  const asHowTo = (message: string) => (
    <Card style={styles.explain} testID="transit-fallback">
      <AppText color="ombra70" accessibilityLiveRegion="polite">
        {message}
      </AppText>
      <Button label={t('fallback.action')} accessibilityHint={t('fallback.hint')} onPress={() => void openTransitDirections(destination, origin.kind === 'gps' ? origin.point : null)} testID="transit-how-to" />
    </Card>
  );

  if (state.status === 'loading') {
    return (
      <View style={styles.group} accessibilityLiveRegion="polite">
        <AppText color="ombra70">{t('list.loading')}</AppText>
        <LoadingState rows={2} />
      </View>
    );
  }

  if (state.status === 'error') {
    // Fuori Palermo (`invalid-argument`): non è un guasto, si invita a scegliere un altro punto.
    if (toApiError(state.error).key === 'invalid-argument') {
      return (
        <Card style={styles.explain} testID="transit-outside">
          <AppText color="ombra70" accessibilityLiveRegion="polite">
            {t('list.outside')}
          </AppText>
          <Button variant="secondary" label={t('from.change')} onPress={onChangeOrigin} />
        </Card>
      );
    }
    return (
      <View style={styles.group} testID="transit-error">
        <ErrorState error={state.error} onRetry={retry} />
        {asHowTo(t('fallback.failed'))}
      </View>
    );
  }

  const { data: loaded } = state;
  // Nessuna fonte valida (orari scaduti o vecchi di due mesi): Google Maps, senza mostrare orari.
  if (shown.length === 0) {
    // Orari scaduti o vecchi di due mesi (o opzioni di sole fonti non valide): niente orari.
    if (usable.length === 0 && (loaded.options.length > 0 || feedUnusable(loaded.feed, now))) {
      return asHowTo(t(loaded.feed.expired ? 'fallback.expired' : 'fallback.stale'));
    }
    return asHowTo(t('fallback.empty', { name: destination.name || t('destinationFallback') }));
  }

  const route =
    selected &&
    buildRouteMap({
      option: selected.option,
      origin,
      originLabel: originLabelFor(origin, home, t),
      destination,
      animate: !reduceMotion,
      attribution: loaded.attribution,
    });

  const nearest = nearestStop(shown);

  return (
    <View style={styles.group}>
      {nearest ? <NearestStopCard nearest={nearest} origin={origin} originLabel={originLabelFor(origin, home, t)} attribution={loaded.attribution} destination={destination} /> : null}
      <AppText variant="headline" accessibilityRole="header" style={styles.listTitle}>
        {t('list.title')}
      </AppText>
      <AppText variant="small" color="ombra70">
        {t('list.openMap')}
      </AppText>
      {shown.map((item) => (
        <DepartureCard key={`${item.option.source}:${item.option.stop.id}:${item.option.route.id}:${item.option.headsign}`} item={item} onOpen={(option, departure) => setSelected({ option, departure })} />
      ))}
      <AppText variant="small" color="ombra70">
        {t('list.notice')}
      </AppText>
      <AppText variant="small" color="ombra70" testID="transit-attribution">
        {loaded.attribution}
      </AppText>
      {selected && route ? (
        <RouteSheet option={selected.option} departure={selected.departure} destination={destination} route={route} attribution={loaded.attribution} onClose={() => setSelected(null)} />
      ) : null}
    </View>
  );
}

// Sulla mappa la posizione dell'utente si chiama «Tu»; gli altri punti di partenza hanno il loro nome.
function originLabelFor(origin: Origin, home: Destination | null | undefined, t: ReturnType<typeof useTransitT>): string {
  return origin.kind === 'gps' ? t('map.you') : originLabel(origin, home, t);
}

const styles = StyleSheet.create({
  root: { gap: spacing.lg },
  group: { gap: spacing.md },
  listTitle: { marginTop: spacing.sm },
  explain: { gap: spacing.md, backgroundColor: colors.calcePuro },
  fromRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm, flexWrap: 'wrap' },
  fromText: { flexShrink: 1 },
});
