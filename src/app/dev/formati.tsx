// Schermata di prova (siciliahost://dev/formati), usata dalla CI iOS: dimostra che sul motore
// del telefono (Hermes) funzionano plurali ICU, date, prezzi e che Firebase Auth parte con la
// sessione salvata. Nessun link dell'app porta qui e non mostra dati di nessuno.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { createFormatter, createTranslator } from 'use-intl';

import { accountAuth, guestHubAuth } from '@/api/firebase';
import { getMessages, TIME_ZONE } from '@/i18n';
import { nativeIntl } from '@/i18n/nativeIntl';
import { formatEventDateRange, romeCalendarDay } from '@/site/eventDate';
import { spacing } from '@/theme';
import { Card } from '@/ui/Card';
import { Header } from '@/ui/Header';
import { Screen } from '@/ui/Screen';
import { AppText } from '@/ui/Text';

const SAMPLE = new Date('2026-12-01T18:30:00Z'); // 19:30 a Palermo
const RANGE_END = new Date('2026-12-04T21:00:00Z');

function formats(language: 'it' | 'en'): { label: string; value: string }[] {
  const run = (label: string, compute: () => string) => {
    try {
      return { label, value: compute() };
    } catch (error) {
      return { label, value: `ERRORE: ${String(error)}` };
    }
  };
  const t = createTranslator({ locale: language, messages: getMessages(language) as never }) as unknown as (
    key: string,
    values: Record<string, number>
  ) => string;
  const format = createFormatter({ locale: language, timeZone: TIME_ZONE });
  return [
    run('plurale', () => `${t('searchBar.nights', { nights: 1 })} · ${t('searchBar.nights', { nights: 3 })}`),
    run('data', () =>
      format.dateTime(SAMPLE, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    ),
    run('prezzo', () => format.number(1234.5, { style: 'currency', currency: 'EUR' })),
    run('intervallo', () => formatEventDateRange(SAMPLE.getTime(), RANGE_END.getTime(), language)),
  ];
}

interface Check {
  text: string;
  failed: boolean;
}

// Due controlli sul motore del telefono. Il formato «en-CA» deve dare AAAA-MM-GG: ci contano i
// moduli copiati dal sito (eventDate, eventFilters, messaging.romeDay, stay.todayInRome). Il
// polacco ha forme plurali sue: prova che i dati del polyfill ci sono.
function engineChecks(): Check[] {
  const check = (label: string, expected: string, compute: () => string): Check => {
    try {
      const value = compute();
      return { text: `${label}: ${value}`, failed: value !== expected };
    } catch (error) {
      return { text: `${label}: ERRORE ${String(error)}`, failed: true };
    }
  };
  const t = createTranslator({ locale: 'pl', messages: getMessages('pl') as never }) as unknown as (
    key: string,
    values: Record<string, number>
  ) => string;
  return [
    check('Giorno di Roma (en-CA)', '2026-12-01', () => romeCalendarDay(SAMPLE.getTime())),
    check('Plurale pl', '2 noce · 5 nocy', () => `${t('searchBar.nights', { nights: 2 })} · ${t('searchBar.nights', { nights: 5 })}`),
  ];
}

type AuthUnderTest = ReturnType<typeof accountAuth> & { _getPersistenceType?: () => string };

async function checkAuth(name: string, getAuth: () => ReturnType<typeof accountAuth>): Promise<Check> {
  try {
    const auth = getAuth() as AuthUnderTest;
    await auth.authStateReady();
    const persistence = auth._getPersistenceType?.() ?? 'sconosciuta';
    const user = auth.currentUser ? 'utente connesso' : 'nessun utente';
    // «NONE» = sessione solo in memoria: la persistenza su AsyncStorage non è partita.
    return { text: `Auth ${name}: persistenza ${persistence} · ${user}`, failed: persistence !== 'LOCAL' };
  } catch (error) {
    return { text: `Auth ${name}: ERRORE ${String(error)}`, failed: true };
  }
}

async function checkStorage(): Promise<Check> {
  try {
    await AsyncStorage.setItem('sh.dev.probe', 'ok');
    const value = await AsyncStorage.getItem('sh.dev.probe');
    await AsyncStorage.removeItem('sh.dev.probe');
    return { text: `AsyncStorage: scrittura e lettura ${value === 'ok' ? 'OK' : 'FALLITE'}`, failed: value !== 'ok' };
  } catch (error) {
    return { text: `AsyncStorage: ERRORE ${String(error)}`, failed: true };
  }
}

const native = (present: boolean, otherwise: string) => (present ? 'nativo' : otherwise);

export default function FormatsScreen() {
  const [checks, setChecks] = useState<Check[]>([]);

  useEffect(() => {
    let active = true;
    Promise.all([checkAuth('account', accountAuth), checkAuth('guest-hub', guestHubAuth), checkStorage()]).then((result) => {
      if (active) setChecks(result);
    });
    return () => {
      active = false;
    };
  }, []);

  const engine = [
    `Motore: ${nativeIntl.hermes ? 'Hermes' : 'non Hermes'}`,
    `PluralRules ${native(nativeIntl.pluralRules, 'polyfill')}`,
    `formatRange ${native(nativeIntl.formatRange, 'ripiego')}`,
    `RelativeTimeFormat ${native(nativeIntl.relativeTimeFormat, 'assente')}`,
    `ListFormat ${native(nativeIntl.listFormat, 'assente')}`,
  ];

  return (
    <Screen testID="route:dev/formati" scroll header={<Header title="dev/formati" />} contentStyle={styles.content}>
      {(['it', 'en'] as const).map((language) => (
        <Card key={language} style={styles.card}>
          <AppText variant="cardTitle">{language}</AppText>
          {formats(language).map((row) => (
            <View key={row.label} style={styles.row}>
              <AppText variant="caption" color="ombra45" style={styles.label}>
                {row.label}
              </AppText>
              <AppText variant="small" color={row.value.startsWith('ERRORE') ? 'coralloFondo' : 'ombra'} style={styles.value}>
                {row.value}
              </AppText>
            </View>
          ))}
        </Card>
      ))}
      <Card style={styles.card}>
        {engine.map((line) => (
          <AppText key={line} variant="small">
            {line}
          </AppText>
        ))}
        {[...engineChecks(), ...checks].map((check) => (
          <AppText key={check.text} variant="small" color={check.failed ? 'coralloFondo' : 'verde'}>
            {check.text}
          </AppText>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.sm },
  card: { padding: spacing.md, gap: spacing.xs },
  row: { flexDirection: 'row', gap: spacing.sm },
  label: { width: 68, paddingTop: 2 },
  value: { flex: 1 },
});
