// «La tua giornata»: pochi passi (interessi, ritmo, quando e quanto, pranzo) e un percorso
// composto sul telefono, ordinato per vicinanza e per orari di apertura. Il risultato si salva solo
// qui (AsyncStorage) e si mostra come ogni altro percorso.
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { isInWalkArea } from '@/features/walk/engine';
import { StartWalkButton } from '@/features/walk/screen/StartWalkButton';
import { useWalkT } from '@/features/walk/screen/useWalkT';
import { colors, spacing } from '@/theme';
import { AppText, Button, LoadingState } from '@/ui';

import { CATALOG, catalogPlace } from '../catalog/data';
import { formatDuration } from '../catalog/walking';
import { GuideShell } from '../components/GuideShell';
import { GuideSection } from '../components/GuideWorld';
import { romeInstant, formatMinutes } from '../hours';
import { useGuideT } from '../useT';
import { FilterChips, ToggleChip } from '../worlds/musei/FilterChips';
import { useNow } from '../worlds/musei/useNow';

import { planRoute } from './plan';
import { RouteView } from './RouteView';
import { clearSavedDay, loadSavedDay, saveDay, type SavedDay } from './storage';
import { composeDay, WIZARD_DURATIONS, WIZARD_INTERESTS, WIZARD_PACES, WIZARD_STARTS, type WizardAnswers, type WizardInterest, type WizardPace, type WizardResult } from './wizard';

const STEPS = ['interests', 'pace', 'when'] as const;
type Step = (typeof STEPS)[number];

export const DEFAULT_ANSWERS = (day: string): WizardAnswers => ({ interests: [], pace: 'balanced', startMinutes: WIZARD_STARTS[1], durationMinutes: WIZARD_DURATIONS[1], lunch: true, day });

export function DayScreen({ now: fixedNow }: { now?: Date }) {
  const t = useGuideT('day');
  const w = useWalkT();
  const router = useRouter();
  const now = useNow(60_000, fixedNow);
  const today = romeInstant(now).date;
  const [loaded, setLoaded] = useState(false);
  const [saved, setSaved] = useState<SavedDay | null>(null);
  const [answers, setAnswers] = useState<WizardAnswers>(() => DEFAULT_ANSWERS(today));
  const [stepIndex, setStepIndex] = useState(0);
  const [result, setResult] = useState<WizardResult | null>(null);

  useEffect(() => {
    let alive = true;
    void loadSavedDay().then((day) => {
      if (!alive) return;
      // Un percorso di un giorno passato non vale più (gli orari di apertura sono di quel giorno).
      if (day && day.route.day === today) {
        setSaved(day);
        setAnswers(day.answers);
        setResult({ route: day.route, warnings: [] });
      }
      setLoaded(true);
    });
    return () => {
      alive = false;
    };
  }, [today]);

  const step: Step = STEPS[stepIndex];
  const toggleInterest = useCallback((id: WizardInterest) => setAnswers((a) => ({ ...a, interests: a.interests.includes(id) ? a.interests.filter((i) => i !== id) : [...a.interests, id] })), []);

  const compose = useCallback(() => {
    const next = composeDay({ ...answers, day: today }, CATALOG);
    setResult(next);
    if (next.route.stops.length > 0) {
      const day: SavedDay = { answers: { ...answers, day: today }, route: next.route, savedAt: new Date().toISOString() };
      setSaved(day);
      void saveDay(day);
    }
  }, [answers, today]);

  const restart = useCallback(() => {
    setResult(null);
    setStepIndex(0);
  }, []);

  const remove = useCallback(() => {
    setSaved(null);
    setResult(null);
    setStepIndex(0);
    setAnswers(DEFAULT_ANSWERS(today));
    void clearSavedDay();
  }, [today]);

  const plan = useMemo(() => (result && result.route.stops.length > 0 ? planRoute(result.route, catalogPlace) : null), [result]);

  if (!loaded) {
    return (
      <GuideShell testID="route:guida/giornata" title={t('title')} lead={t('lead')} art="gite" accent={colors.verde} sourcesNote={false}>
        <LoadingState />
      </GuideShell>
    );
  }

  return (
    <GuideShell testID="route:guida/giornata" title={t('title')} lead={t('lead')} art="gite" accent={colors.verde}>
      {result ? (
        <View style={styles.block} testID="day-result">
          <GuideSection title={t('result.title')} description={saved ? t('result.saved') : undefined}>
            {result.warnings.includes('noMatches') ? <AppText color="soleScuro" testID="day-warning-noMatches">{t('warnings.noMatches')}</AppText> : null}
            {result.warnings.includes('fewStops') ? <AppText color="soleScuro" testID="day-warning-fewStops">{t('warnings.fewStops')}</AppText> : null}
            {result.warnings.includes('noLunch') ? <AppText color="soleScuro" testID="day-warning-noLunch">{t('warnings.noLunch')}</AppText> : null}
            {plan?.stops[0] && isInWalkArea(plan.stops[0].place.coordinates) ? (
              <StartWalkButton
                kind="tour"
                variant="primary"
                stops={plan.stops.map(({ place }) => ({ id: place.id, name: place.name, ...place.coordinates }))}
                label={w('start.tour')}
                offerTransit
                testID="day-walk"
              />
            ) : null}
            {plan ? <RouteView plan={plan} now={now} /> : null}
            <AppText variant="caption" color="ombra70">
              {t('result.hours')}
            </AppText>
          </GuideSection>
          <Button variant="secondary" label={t('result.change')} onPress={restart} testID="day-change" />
          {saved ? <Button variant="secondary" label={t('result.delete')} accessibilityHint={t('result.deleteHint')} onPress={remove} testID="day-delete" /> : null}
          <Button variant="secondary" label={t('result.routes')} onPress={() => router.push('/guida/percorsi')} />
        </View>
      ) : (
        <View style={styles.block} testID={`day-step:${step}`}>
          <AppText variant="small" color="ombra70" accessibilityLiveRegion="polite" testID="day-progress">
            {t('progress', { current: stepIndex + 1, total: STEPS.length })}
          </AppText>

          {step === 'interests' ? (
            <GuideSection title={t('interests.title')} description={t('interests.hint')}>
              <View style={styles.chips} accessibilityLabel={t('interests.title')}>
                {WIZARD_INTERESTS.map((id) => (
                  <ToggleChip key={id} testID={`day-interest:${id}`} label={t(`interests.${id}`)} value={answers.interests.includes(id)} onChange={() => toggleInterest(id)} />
                ))}
              </View>
            </GuideSection>
          ) : null}

          {step === 'pace' ? (
            <GuideSection title={t('pace.title')} description={t('pace.hint')}>
              <FilterChips<WizardPace>
                testID="day-pace"
                accessibilityLabel={t('pace.title')}
                value={answers.pace}
                onChange={(pace) => setAnswers((a) => ({ ...a, pace }))}
                options={WIZARD_PACES.map((id) => ({ id, label: t(`pace.${id}`) }))}
              />
              <AppText variant="small" color="ombra70" testID="day-pace-note">
                {t(`pace.${answers.pace}Note`)}
              </AppText>
            </GuideSection>
          ) : null}

          {step === 'when' ? (
            <View style={styles.block}>
              <GuideSection title={t('start.title')}>
                <FilterChips<string>
                  testID="day-start"
                  accessibilityLabel={t('start.title')}
                  value={String(answers.startMinutes)}
                  onChange={(value) => setAnswers((a) => ({ ...a, startMinutes: Number(value) }))}
                  options={WIZARD_STARTS.map((minutes) => ({ id: String(minutes), label: formatMinutes(minutes) }))}
                />
              </GuideSection>
              <GuideSection title={t('duration.title')}>
                <FilterChips<string>
                  testID="day-duration"
                  accessibilityLabel={t('duration.title')}
                  value={String(answers.durationMinutes)}
                  onChange={(value) => setAnswers((a) => ({ ...a, durationMinutes: Number(value) }))}
                  options={WIZARD_DURATIONS.map((minutes) => ({ id: String(minutes), label: formatDuration(minutes) }))}
                />
              </GuideSection>
              <GuideSection title={t('lunch.title')} description={t('lunch.hint')}>
                <ToggleChip testID="day-lunch" label={t('lunch.label')} value={answers.lunch} onChange={(lunch) => setAnswers((a) => ({ ...a, lunch }))} />
              </GuideSection>
            </View>
          ) : null}

          <View style={styles.nav}>
            {stepIndex > 0 ? <Button variant="secondary" label={t('back')} onPress={() => setStepIndex((i) => i - 1)} testID="day-back" /> : null}
            {stepIndex < STEPS.length - 1 ? (
              <Button label={t('next')} onPress={() => setStepIndex((i) => i + 1)} disabled={step === 'interests' && answers.interests.length === 0} testID="day-next" />
            ) : (
              <Button label={t('compose')} onPress={compose} testID="day-compose" />
            )}
          </View>
        </View>
      )}
    </GuideShell>
  );
}

const styles = StyleSheet.create({
  block: { gap: spacing.lg },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  nav: { gap: spacing.sm },
});
