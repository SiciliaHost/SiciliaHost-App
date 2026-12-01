// La navetta SiciliaHost, quella che il sito mostra su ogni annuncio: tariffe vere del sito, un
// piccolo calcolo «a che ora atterri?» e l'invito a sceglierla al momento della prenotazione.
// L'unico pulsante corallo della schermata è qui.
import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useFormatter } from 'use-intl';

import { SHUTTLE_NIGHT_FROM_HOUR, SHUTTLE_NIGHT_TO_HOUR, SHUTTLE_PRICE_PALERMO, SHUTTLE_PRICE_PALERMO_PEAK, SHUTTLE_PRICE_TRAPANI } from '@/site/shuttle';
import { colors, radius, spacing, touch } from '@/theme';
import { AppText, Button, Card, Input, PressableScale } from '@/ui';

import { useGuideT, useSiteT } from '../../useT';
import { normalizeTime, palermoShuttleQuote } from './shuttle';

const REASON_KEY = { standard: 'standard', night: 'night', holiday: 'holidayFare' } as const;
const hour = (h: number) => `${String(h).padStart(2, '0')}:00`;

// In mono solo le tariffe (regola del biglietto).
const fare = (chunks: ReactNode) => (
  <AppText key={String(chunks)} variant="price">
    {chunks}
  </AppText>
);

function Choice({ label, selected, onPress, testID }: { label: string; selected: boolean; onPress: () => void; testID?: string }) {
  return (
    <PressableScale testID={testID} accessibilityRole="radio" accessibilityLabel={label} accessibilityState={{ selected }} onPress={onPress} scaleTo={0.97} style={[styles.choice, selected && styles.choiceOn]} haptic>
      <AppText variant="button" color={selected ? 'calce' : 'ombra'} align="center">
        {label}
      </AppText>
    </PressableScale>
  );
}

export function ShuttleSection() {
  const router = useRouter();
  const site = useSiteT('shuttle');
  const a = useGuideT('worlds.aeroporto.shuttle');
  const format = useFormatter();
  const [time, setTime] = useState('');
  const [holiday, setHoliday] = useState(false);
  const quote = palermoShuttleQuote(time, holiday);
  const invalid = time.trim() !== '' && normalizeTime(time) === null;
  const money = (amount: number) => format.number(amount, { style: 'currency', currency: 'EUR', minimumFractionDigits: 0 });

  return (
    <Card testID="airport-shuttle" style={styles.card}>
      <AppText variant="cardTitle" accessibilityRole="header">
        {site('bannerTitle')}
      </AppText>
      <AppText variant="small" color="ombra70">
        {site('bannerIntro')}
      </AppText>
      <AppText variant="small" color="ombra70">
        {site.rich('palermoRates', { standard: SHUTTLE_PRICE_PALERMO, peak: SHUTTLE_PRICE_PALERMO_PEAK, from: hour(SHUTTLE_NIGHT_FROM_HOUR), to: hour(SHUTTLE_NIGHT_TO_HOUR), m: fare })}
      </AppText>
      <AppText variant="small" color="ombra70">
        {site.rich('trapaniRate', { price: SHUTTLE_PRICE_TRAPANI, m: fare })}
      </AppText>

      <View style={styles.calc}>
        <AppText variant="bodyStrong" accessibilityRole="header">
          {a('calcTitle')}
        </AppText>
        <Input
          testID="airport-shuttle-time"
          label={a('timeLabel')}
          hint={a('timeHint')}
          error={invalid ? a('timeInvalid') : null}
          value={time}
          onChangeText={setTime}
          keyboardType="numbers-and-punctuation"
          maxLength={5}
          autoCorrect={false}
        />
        <View style={styles.choices} accessibilityRole="radiogroup">
          <Choice testID="airport-shuttle-weekday" label={a('weekday')} selected={!holiday} onPress={() => setHoliday(false)} />
          <Choice testID="airport-shuttle-holiday" label={a('holiday')} selected={holiday} onPress={() => setHoliday(true)} />
        </View>
        {quote ? (
          <View testID="airport-shuttle-result" accessible accessibilityLiveRegion="polite" accessibilityLabel={`${a(REASON_KEY[quote.reason])}: ${money(quote.price)}`} style={styles.result}>
            <AppText variant="price">{money(quote.price)}</AppText>
            <AppText variant="small" color="ombra70" style={styles.resultText}>
              {a(REASON_KEY[quote.reason])}
            </AppText>
          </View>
        ) : null}
      </View>

      <AppText variant="small" color="ombra45">
        {site('bannerNote')}
      </AppText>
      <Button testID="airport-shuttle-cta" label={a('cta')} onPress={() => router.push('/search')} />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  calc: { gap: spacing.md, paddingTop: spacing.sm },
  choices: { flexDirection: 'row', gap: spacing.sm },
  choice: { flex: 1, minHeight: touch.button, justifyContent: 'center', paddingHorizontal: spacing.md, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.ombra25, backgroundColor: colors.calcePuro },
  choiceOn: { backgroundColor: colors.ombra, borderColor: colors.ombra },
  result: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  resultText: { flex: 1 },
});
