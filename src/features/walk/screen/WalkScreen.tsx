// La schermata /cammina: l'indicazione grande in alto, la mappa col percorso, e in basso quanto manca,
// la prossima tappa, voce, curiosità e «Termina». La guida non vive qui: legge il controllore, che
// continua anche se la schermata si chiude.
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, useWindowDimensions, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { PlaceLink } from '@/features/guide/components/PlaceLink';
import { openUrl } from '@/features/guide/links';
import { formatDistance } from '@/features/guide/geo';
import { formatDuration } from '@/features/guide/catalog/walking';
import { TransitButton } from '@/features/transit';
import { useLanguage } from '@/i18n';
import { colors, radius, shadow, spacing } from '@/theme';
import { AppText, Button, EmptyState, Header, LoadingState, MapView, Screen } from '@/ui';

import { Cactus, type CactusPose } from '../cactus';
import { currentInstruction, type Instruction } from '../runtime/instruction';
import { walkController } from '../runtime/instance';
import { actionText, capitalize, type WalkTranslate } from '../runtime/texts';
import type { WalkSnapshot } from '../runtime/types';
import { useWalk } from '../runtime/useWalk';
import { departuresHref } from './departures';
import { TurnArrow } from './TurnArrow';
import { useWalkT } from './useWalkT';

const TEST_ID = 'route:cammina';
const AWAKE_TAG = 'walk';
const CHECK_EVERY_MS = 5_000;

export function WalkScreen() {
  const t = useWalkT();
  const walk = useWalk();
  const walking = walk.status === 'walking';

  // Schermo acceso solo mentre si guarda la guida; e, finché si guarda, si ricontrollano i limiti di
  // tempo e la posizione del telefono (il sistema non avvisa quando la si spegne).
  useFocusEffect(
    useCallback(() => {
      if (!walking) return;
      void activateKeepAwakeAsync(AWAKE_TAG).catch(() => undefined);
      const timer = setInterval(() => void walkController.check(), CHECK_EVERY_MS);
      return () => {
        clearInterval(timer);
        void deactivateKeepAwake(AWAKE_TAG)?.catch(() => undefined);
      };
    }, [walking])
  );
  useEffect(() => {
    void walkController.loadPreferences();
  }, []);

  return (
    <Screen testID={TEST_ID} flush header={<Header title={t('screen.title')} />} contentStyle={styles.screen}>
      {walk.walk ? (
        <Walking walk={walk} />
      ) : walk.status === 'starting' ? (
        <View style={styles.padded} accessibilityLiveRegion="polite">
          <AppText color="ombra70">{t('screen.starting')}</AppText>
          <LoadingState rows={2} />
        </View>
      ) : walk.status === 'ended' ? (
        <Ended walk={walk} />
      ) : (
        <Empty />
      )}
    </Screen>
  );
}

function Empty() {
  const t = useWalkT();
  const router = useRouter();
  return (
    <View style={styles.padded}>
      <View style={styles.center}>
        <Cactus pose="guide" size={160} />
      </View>
      <EmptyState title={t('screen.empty.title')} body={t('screen.empty.body')} actionLabel={t('screen.empty.action')} onAction={() => router.push('/guida/percorsi')} />
    </View>
  );
}

function Ended({ walk }: { walk: WalkSnapshot }) {
  const t = useWalkT();
  const router = useRouter();
  const { busStop, departuresFor, endReason } = walk;
  const arrived = endReason === 'arrived';
  return (
    <ScrollView contentContainerStyle={styles.ended}>
      <Cactus pose={arrived ? 'arrived' : 'guide'} size={200} testID="walk-cactus" />
      <AppText variant="title" align="center" accessibilityRole="header" accessibilityLiveRegion="polite" testID="walk-ended">
        {t(`screen.ended.${endReason ?? 'stopped'}`)}
      </AppText>
      {busStop ? (
        <View style={styles.stretch}>
          <AppText align="center">{t('screen.bus', { name: busStop.name })}</AppText>
          <TransitButton destination={{ name: busStop.name, lat: busStop.lat, lng: busStop.lng }} testID="walk-bus" />
        </View>
      ) : null}
      {departuresFor ? (
        <Button
          label={t('pill.arrived')}
          onPress={() => {
            walkController.consumeDepartures();
            router.replace(departuresHref(departuresFor));
          }}
          testID="walk-departures"
        />
      ) : null}
      <Button variant="secondary" label={t('screen.close')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} testID="walk-close" />
    </ScrollView>
  );
}

/** La posa del Cactus, dal più urgente. */
export function poseOf(walk: WalkSnapshot): CactusPose {
  if (walk.walk?.offRoute || walk.location !== 'ok' || walk.signal !== 'ok') return 'lost';
  return walk.story ? 'story' : 'guide';
}

/** La riga di avviso sotto l'indicazione: una sola, la più urgente. */
function warningOf(walk: WalkSnapshot): { key: string; alert: boolean } | null {
  if (walk.location === 'off') return { key: 'screen.off', alert: true };
  if (walk.location === 'denied') return { key: 'screen.denied', alert: true };
  if (walk.signal === 'weak') return { key: 'screen.weak', alert: true };
  if (walk.walk?.offRoute) return { key: 'screen.offRoute', alert: true };
  if (walk.rerouted) return { key: 'screen.rerouted', alert: false };
  return null;
}

function Walking({ walk }: { walk: WalkSnapshot }) {
  const t = useWalkT();
  const { language } = useLanguage();
  const { height } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const state = walk.walk as NonNullable<WalkSnapshot['walk']>;
  const instruction = currentInstruction(state);
  const warning = warningOf(walk);
  const stop = state.plan.stops[state.stopIndex];
  const stops = useMemo(() => state.plan.stops.map(({ name, lat, lng }) => ({ name, lat, lng })), [state.plan.stops]);
  const pose = poseOf(walk);

  const confirmEnd = () =>
    Alert.alert(t('screen.confirm.title'), t('screen.confirm.body'), [
      { text: t('screen.confirm.no'), style: 'cancel' },
      { text: t('screen.end'), style: 'destructive', onPress: () => void walkController.end() },
    ]);

  return (
    <View style={styles.fill}>
      <InstructionPanel instruction={instruction} waiting={walk.signal === 'waiting'} t={t} />
      {warning ? (
        <View style={styles.warning} accessibilityLiveRegion="polite" testID="walk-warning">
          <AppText variant="small" color={warning.alert ? 'soleScuro' : 'verde'}>
            {t(warning.key)}
          </AppText>
        </View>
      ) : null}

      <View style={styles.fill}>
        <MapView
          mode="walk"
          stops={stops}
          path={state.plan.path}
          me={walk.position ? { ...walk.position, label: t('screen.you'), animate: !reduceMotion } : null}
          accessibilityLabel={t('screen.map')}
          style={styles.map}
        />
        {walk.story ? (
          <View style={styles.story} testID="walk-story">
            <Cactus pose={pose} size={72} testID="walk-cactus" />
            <ScrollView style={{ maxHeight: Math.round(height * 0.22) }} contentContainerStyle={styles.storyText}>
              {walk.story.placeId ? (
                <PlaceLink id={walk.story.placeId} variant="cardTitle" testID="walk-story-place">
                  {walk.story.name}
                </PlaceLink>
              ) : (
                <AppText variant="cardTitle" accessibilityRole="header">
                  {walk.story.name}
                </AppText>
              )}
              <AppText variant="small" accessibilityLiveRegion="polite">
                {walk.story.text[language] || walk.story.text.it}
              </AppText>
              <View style={styles.storyActions}>
                <StorySource url={walk.story.source} />
                <Button variant="link" label={t('screen.close')} accessibilityHint={t('screen.storyClose')} onPress={walkController.dismissStory} testID="walk-story-close" />
              </View>
            </ScrollView>
          </View>
        ) : (
          <View pointerEvents="none" style={styles.mascot}>
            <Cactus pose={pose} size={96} mirrored={pose === 'guide' && !!instruction?.maneuver.endsWith('left')} testID="walk-cactus" />
          </View>
        )}
      </View>

      <ScrollView style={[styles.panel, { maxHeight: Math.round(height * 0.34) }]} contentContainerStyle={styles.panelContent} testID="walk-panel">
        <AppText variant="headline" testID="walk-remaining">
          {t('screen.remaining', { duration: formatDuration(state.remainingMinutes), distance: formatDistance(state.remainingM / 1000, language) })}
        </AppText>
        {stop ? (
          <View testID="walk-next-stop">
            <AppText variant="small" color="ombra70">
              {t(state.stopIndex === state.plan.stops.length - 1 ? 'screen.destination' : 'screen.next')}
            </AppText>
            <PlaceLink id={stop.id} variant="bodyStrong">
              {stop.name}
            </PlaceLink>
          </View>
        ) : null}
        {walk.busStop && walk.target ? (
          <AppText variant="small" color="soleScuro">
            {t('screen.busAhead', { target: walk.target.name, name: walk.busStop.name })}
          </AppText>
        ) : null}
        {walk.notificationsDenied ? (
          <AppText variant="small" color="ombra70" testID="walk-no-notifications">
            {t('screen.notifications')}
          </AppText>
        ) : null}
        <View style={styles.switches}>
          <Toggle label={t('screen.voice')} value={walk.voice} onChange={walkController.setVoice} testID="walk-voice" />
          <Toggle label={t('screen.stories')} value={walk.stories} onChange={walkController.setStories} testID="walk-stories" />
        </View>
        <Button variant="secondary" label={t('screen.end')} onPress={confirmEnd} testID="walk-end" />
        <AppText variant="caption" color="ombra70">
          {`© OpenStreetMap contributors. ${t('screen.odbl')}`}
        </AppText>
      </ScrollView>
    </View>
  );
}

function StorySource({ url }: { url: string }) {
  const t = useWalkT();
  return <Button variant="link" label={t('screen.source')} accessibilityHint={t('screen.sourceHint')} onPress={() => void openUrl(url)} testID="walk-story-source" />;
}

function InstructionPanel({ instruction, waiting, t }: { instruction: Instruction | null; waiting: boolean; t: WalkTranslate }) {
  const { language } = useLanguage();
  return (
    <View style={styles.instruction} testID="walk-instruction">
      {waiting || !instruction ? (
        <AppText variant="headline" color="calcePuro" accessibilityLiveRegion="polite" style={styles.grow}>
          {t('screen.waiting')}
        </AppText>
      ) : (
        <>
          <TurnArrow maneuver={instruction.maneuver} />
          <View style={styles.grow}>
            {instruction.meters !== null ? (
              <AppText variant="display" color="calcePuro" testID="walk-distance">
                {formatDistance(instruction.meters / 1000, language)}
              </AppText>
            ) : null}
            {/* L'annuncio ai lettori di schermo cambia con la manovra, non a ogni metro. */}
            <AppText variant="headline" color="calcePuro" accessibilityLiveRegion="polite">
              {capitalize(actionText(t, instruction))}
            </AppText>
          </View>
        </>
      )}
    </View>
  );
}

function Toggle({ label, value, onChange, testID }: { label: string; value: boolean; onChange: (next: boolean) => void; testID: string }) {
  return (
    <View style={styles.toggle}>
      <AppText>{label}</AppText>
      <Switch testID={testID} accessibilityLabel={label} value={value} onValueChange={onChange} trackColor={{ true: colors.verde, false: colors.ombra25 }} thumbColor={colors.calcePuro} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { gap: 0, paddingTop: 0, paddingBottom: 0 },
  fill: { flex: 1 },
  grow: { flex: 1 },
  stretch: { alignSelf: 'stretch', gap: spacing.md },
  padded: { padding: spacing.gutter, gap: spacing.lg },
  center: { alignItems: 'center' },
  ended: { padding: spacing.gutter, gap: spacing.lg, alignItems: 'center' },
  instruction: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, backgroundColor: colors.ombra, paddingHorizontal: spacing.gutter, paddingVertical: spacing.lg },
  warning: { paddingHorizontal: spacing.gutter, paddingVertical: spacing.sm, backgroundColor: colors.calcePuro, borderBottomWidth: 1, borderBottomColor: colors.ombra12 },
  map: { flex: 1, aspectRatio: undefined, borderRadius: 0 },
  mascot: { position: 'absolute', left: spacing.sm, bottom: spacing.sm },
  story: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.md,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    padding: spacing.md,
    backgroundColor: colors.calcePuro,
    borderRadius: radius.soft,
    borderWidth: 1,
    borderColor: colors.ombra12,
    ...shadow.lift,
  },
  storyText: { gap: spacing.xs },
  storyActions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  panel: { flexGrow: 0 },
  panelContent: { paddingHorizontal: spacing.gutter, paddingVertical: spacing.lg, gap: spacing.md },
  switches: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.xl, rowGap: spacing.sm },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 48 },
});
