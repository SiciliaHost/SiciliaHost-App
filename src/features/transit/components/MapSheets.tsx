// Le mappe a tutto schermo che salgono dal basso: il percorso della partenza scelta, la fermata più
// vicina e la scelta di un punto di partenza. Sono `Modal` (non rotte): i dati non stanno in un URL e il
// tasto Indietro di Android le chiude (`onRequestClose`).
import { useState, type ReactNode } from 'react';
import { Linking, Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { initialWindowMetrics, SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { colors, radius, spacing, touch } from '@/theme';
import { AppText, Button, Icon, MapView, type LatLng, type RouteMapData, type StopMapData } from '@/ui';

import { roundMeters, walkMinutes, type NearestStop } from '../logic';
import { headsignText, lineName, walkText } from '../present';
import type { Departure, DepartureOption, Destination } from '../types';
import { useTransitT } from '../useT';
import { RouteBadge } from './RouteBadge';

// Un Modal è una finestra a parte: ha bisogno del suo SafeAreaProvider (su Android soprattutto). Senza
// misure iniziali (nei test) il provider non mostrerebbe nulla finché il nativo non le dà.
const NO_INSETS = { frame: { x: 0, y: 0, width: 0, height: 0 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };

function Sheet({ title, closeLabel, onClose, children, testID }: { title: string; closeLabel: string; onClose: () => void; children: ReactNode; testID: string }) {
  const reduceMotion = useReducedMotion();
  return (
    <Modal visible animationType={reduceMotion ? 'none' : 'slide'} onRequestClose={onClose} statusBarTranslucent>
      <SafeAreaProvider initialMetrics={initialWindowMetrics ?? NO_INSETS}>
        <SafeAreaView style={styles.sheet} testID={testID}>
          <View style={styles.bar}>
            <AppText variant="cardTitle" accessibilityRole="header" numberOfLines={2} style={styles.barTitle}>
              {title}
            </AppText>
            <Pressable accessibilityRole="button" accessibilityLabel={closeLabel} onPress={onClose} style={({ pressed }) => [styles.close, pressed && styles.closePressed]} testID="sheet-close">
              <Icon name="close" />
            </Pressable>
          </View>
          {children}
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}

function useMapHeight(share: number) {
  const { height } = useWindowDimensions();
  return { height: Math.round(height * share), aspectRatio: undefined };
}

export interface RouteSheetProps {
  option: DepartureOption;
  departure: Departure;
  destination: Destination;
  route: RouteMapData;
  attribution: string;
  onClose: () => void;
}

/** La mappa che scorre alla fermata, la evidenzia e mostra il percorso; sotto, lo stesso in parole. */
export function RouteSheet({ option, departure, destination, route, attribution, onClose }: RouteSheetProps) {
  const t = useTransitT();
  const m = useTransitT('map');
  const mapStyle = useMapHeight(0.5);
  const to = destination.name || t('destinationFallback');
  const walkIn = option.stop.walkMeters;
  const steps = [
    m('walkToStop', { meters: roundMeters(walkIn), minutes: walkMinutes(walkIn), stop: option.stop.name }),
    m('ride', { line: lineName(option, t), headsign: headsignText(option, t), time: departure.time }),
    option.toStop ? m('getOff', { stop: option.toStop.name, time: option.toStop.arrival }) : null,
    option.toStop ? m('walkToDestination', { meters: roundMeters(option.toStop.walkMeters), minutes: walkMinutes(option.toStop.walkMeters), destination: to }) : m('noArrival', { destination: to }),
  ].filter((step): step is string => step !== null);

  return (
    <Sheet title={m('title', { name: option.stop.name })} closeLabel={m('close')} onClose={onClose} testID="transit-route-sheet">
      <MapView mode="route" route={route} style={[styles.map, mapStyle]} accessibilityLabel={m('label')} />
      <ScrollView contentContainerStyle={styles.body}>
        <AppText variant="small" color="ombra70">
          {m('legend')}
        </AppText>
        <AppText variant="headline" accessibilityRole="header">
          {m('stepsTitle')}
        </AppText>
        {steps.map((step, index) => (
          <View key={index} style={styles.step}>
            <View style={styles.stepNumber}>
              <AppText variant="caption" color="calcePuro">
                {index + 1}
              </AppText>
            </View>
            <AppText style={styles.stepText}>{step}</AppText>
          </View>
        ))}
        <AppText variant="small" color="ombra70" testID="transit-attribution-sheet">
          {attribution}
        </AppText>
        {/* Avvisi dell'operatore (HERE chiede di mostrarli interi con il percorso); il link si apre fuori. */}
        {option.attributions?.map((notice, index) =>
          notice.href ? (
            <Pressable key={index} accessibilityRole="link" onPress={() => void Linking.openURL(notice.href!).catch(() => undefined)} testID={`transit-notice:${index}`}>
              <AppText variant="small" color="ombra70" style={styles.noticeLink}>
                {notice.text}
              </AppText>
            </Pressable>
          ) : (
            <AppText key={index} variant="small" color="ombra70" testID={`transit-notice:${index}`}>
              {notice.text}
            </AppText>
          ),
        )}
      </ScrollView>
    </Sheet>
  );
}

export interface StopSheetProps {
  nearest: NearestStop;
  map: StopMapData;
  attribution: string;
  onClose: () => void;
}

/** La fermata più vicina su una mappa che si sposta e si ingrandisce, con la camminata e le linee. */
export function StopSheet({ nearest, map, attribution, onClose }: StopSheetProps) {
  const t = useTransitT();
  const { height } = useWindowDimensions();
  const { stop } = nearest.option;
  return (
    <Sheet title={t('map.title', { name: stop.name })} closeLabel={t('map.close')} onClose={onClose} testID="transit-stop-sheet">
      <MapView mode="stop" stop={map} style={[styles.map, styles.fill]} accessibilityLabel={t('nearest.mapLabel', { name: stop.name })} />
      <ScrollView style={[styles.panel, { maxHeight: Math.round(height * 0.45) }]} contentContainerStyle={styles.body}>
        <AppText variant="bodyStrong">{walkText(stop.walkMeters, nearest.walkMinutes, t)}</AppText>
        <LineBadges lines={nearest.lines} />
        <AppText variant="small" color="ombra70">
          {t('map.legend')}
        </AppText>
        <AppText variant="small" color="ombra70">
          {attribution}
        </AppText>
      </ScrollView>
    </Sheet>
  );
}

/** Le linee che partono da una fermata, nel loro colore; a voce si leggono per nome. */
export function LineBadges({ lines }: { lines: DepartureOption[] }) {
  const t = useTransitT();
  return (
    <View style={styles.lines} accessible accessibilityLabel={lines.map((option) => lineName(option, t)).join(', ')}>
      {lines.map((option) => (
        <RouteBadge key={option.route.id} label={option.route.shortName} color={option.route.color} train={option.route.type === 'train'} />
      ))}
    </View>
  );
}

export interface PickSheetProps {
  center: LatLng;
  onConfirm: (point: LatLng) => void;
  onClose: () => void;
}

/** Un tocco sulla mappa segna il punto; «Parto da qui» lo conferma. */
export function PickSheet({ center, onConfirm, onClose }: PickSheetProps) {
  const t = useTransitT('pick');
  const mapStyle = useMapHeight(0.6);
  const [picked, setPicked] = useState<LatLng | null>(null);
  return (
    <Sheet title={t('title')} closeLabel={t('close')} onClose={onClose} testID="transit-pick-sheet">
      <MapView mode="pick" center={center} onPick={setPicked} style={[styles.map, mapStyle]} accessibilityLabel={t('mapLabel')} />
      <View style={styles.body}>
        <AppText color="ombra70" accessibilityLiveRegion="polite">
          {picked ? t('chosen') : t('hint')}
        </AppText>
        <Button label={t('confirm')} disabled={!picked} onPress={() => picked && onConfirm(picked)} testID="pick-confirm" />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  noticeLink: { textDecorationLine: 'underline', minHeight: touch.min },
  sheet: { flex: 1, backgroundColor: colors.calce },
  bar: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingLeft: spacing.gutter, paddingRight: spacing.sm, minHeight: touch.button },
  barTitle: { flex: 1 },
  close: { width: touch.button, height: touch.button, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  closePressed: { backgroundColor: colors.ombra12 },
  map: { borderRadius: 0, width: '100%' },
  fill: { flex: 1, aspectRatio: undefined },
  panel: { flexGrow: 0 },
  lines: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  body: { padding: spacing.gutter, gap: spacing.md },
  step: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  stepNumber: { width: 24, height: 24, borderRadius: radius.pill, backgroundColor: colors.ombra, alignItems: 'center', justifyContent: 'center' },
  stepText: { flex: 1 },
});
