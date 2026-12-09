// pagamento/[bookingId]?t=…: come versare la caparra all'host. L'app non incassa nulla: si
// mostrano importo, scadenza e i dati dell'host (IBAN e causale da copiare, PayPal.me che si apre
// nel browser). Come DepositPayment del sito.
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Linking, RefreshControl, StyleSheet, View } from 'react-native';
import { useFormatter } from 'use-intl';

import { useLanguage } from '@/i18n';
import type { DepositInstructions, DepositPaymentData } from '@/site/firebaseTypes';
import { localizedText } from '@/site/localizedText';
import { colors, spacing } from '@/theme';
import { AppText, Button, EmptyState, ErrorState, Header, LoadingState, Screen } from '@/ui';

import { CopyRow } from '../components/CopyRow';
import { FunnelCard } from '../components/FunnelCard';
import { Notice } from '../components/Notice';
import { ShuttleSummary } from '../components/ShuttleSummary';
import { TicketText } from '../components/TicketText';
import { useMoney, useStayDay, useT } from '../format';
import { useDepositPayment } from '../hooks/useDepositPayment';
import { amountForCopy, depositView, ibanForCopy, ibanForDisplay, safePaymentUrl } from '../logic/deposit';
import { firstParam } from '../logic/params';

export const DEPOSIT_TEST_ID = 'route:pagamento/[bookingId]';

export function DepositScreen() {
  const raw = useLocalSearchParams<{ bookingId: string; t?: string }>();
  const bookingId = firstParam(raw.bookingId);
  const { state, retry, refresh } = useDepositPayment(bookingId, firstParam(raw.t));
  const t = useT('depositPayment');
  const a = useT('app.booking.deposit');
  const routes = useT('app.core.routes');
  const router = useRouter();
  const header = <Header title={routes('payment')} />;
  const home = () => router.replace('/');

  if (state.status !== 'ready') {
    return (
      <Screen testID={DEPOSIT_TEST_ID} scroll header={header}>
        {state.status === 'loading' ? (
          <LoadingState rows={2} />
        ) : state.status === 'error' ? (
          <ErrorState error={state.error} onRetry={retry} />
        ) : (
          <EmptyState title={a('invalidTitle')} body={t('invalid')} actionLabel={t('backToHome')} onAction={home} />
        )}
      </Screen>
    );
  }

  return (
    <Screen
      testID={DEPOSIT_TEST_ID}
      scroll
      header={header}
      scrollProps={{ refreshControl: <RefreshControl refreshing={state.refreshing} onRefresh={refresh} tintColor={colors.ombra} /> }}
    >
      {state.refreshFailed ? <Notice tone="info" text={a('refreshFailed')} /> : null}
      <DepositBody data={state.data} onHome={home} onStays={() => router.push('/miei-soggiorni')} />
    </Screen>
  );
}

function StayLine({ data }: { data: DepositPaymentData }) {
  const t = useT('depositPayment');
  const { language } = useLanguage();
  const day = useStayDay();
  const checkIn = day(data.checkIn);
  const checkOut = day(data.checkOut);
  return (
    <TicketText
      variant="small"
      color="ombra70"
      text={t('stay', { property: localizedText(data.propertyName, language), checkIn, checkOut })}
      figures={[checkIn, checkOut]}
    />
  );
}

function DepositBody({ data, onHome, onStays }: { data: DepositPaymentData; onHome: () => void; onStays: () => void }) {
  const t = useT('depositPayment');
  const sent = useT('app.booking.sent');
  const view = depositView(data);

  if (view.kind !== 'instructions') {
    const key = view.kind;
    return (
      <>
        <FunnelCard title={t(`${key}Title`)}>
          <StayLine data={data} />
          <AppText>{t(`${key}Body`)}</AppText>
        </FunnelCard>
        <Button variant="secondary" label={key === 'confirmed' ? sent('stays') : t('backToHome')} onPress={key === 'confirmed' ? onStays : onHome} />
      </>
    );
  }
  return <Instructions data={data} instructions={view.instructions} />;
}

function Instructions({ data, instructions }: { data: DepositPaymentData; instructions: DepositInstructions }) {
  const t = useT('depositPayment');
  const a = useT('app.booking.deposit');
  const money = useMoney();
  const format = useFormatter();
  const [openFailed, setOpenFailed] = useState(false);
  const { bank } = instructions;
  const paypal = safePaymentUrl(instructions.paypalMeUrl);
  const due =
    data.depositDueAt !== null
      ? format.dateTime(new Date(data.depositDueAt), { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })
      : null;

  async function openPaypal() {
    if (!paypal) return;
    try {
      await Linking.openURL(paypal);
      setOpenFailed(false);
    } catch {
      setOpenFailed(true);
    }
  }

  return (
    <>
      <FunnelCard title={t('title')}>
        <StayLine data={data} />
        <View style={styles.amounts}>
          <View style={styles.amountRow}>
            <AppText variant="bodyStrong" style={styles.amountLabel}>
              {t('depositLabel', { percent: data.depositPercent })}
            </AppText>
            <AppText variant="price">{money(instructions.amount)}</AppText>
          </View>
          {data.total !== null ? (
            <View style={styles.amountRow}>
              <AppText color="ombra70" style={styles.amountLabel}>
                {t('totalLabel')}
              </AppText>
              <AppText variant="date" color="ombra70">
                {money(data.total)}
              </AppText>
            </View>
          ) : null}
        </View>
        {due ? <TicketText variant="small" color="ombra70" text={t('dueBy', { date: due })} figures={[due]} /> : null}
        <ShuttleSummary shuttle={data.shuttle} />
      </FunnelCard>

      <AppText color="ombra70">{t('intro')}</AppText>

      {bank ? (
        <View style={styles.section}>
          <AppText variant="headline" accessibilityRole="header">
            {t('bankTitle')}
          </AppText>
          <CopyRow label={t('holder')} value={bank.accountHolder} />
          {/* Col solo bonifico copiare l'IBAN è l'unico invito della pagina (con PayPal lo è il suo pulsante). */}
          <CopyRow
            label="IBAN"
            value={ibanForDisplay(bank.iban)}
            copyValue={ibanForCopy(bank.iban)}
            prominentLabel={paypal ? undefined : a('copyIban')}
          />
          {bank.bic ? <CopyRow label="BIC/SWIFT" value={bank.bic} /> : null}
          {bank.bankName ? <CopyRow label={t('bankName')} value={bank.bankName} /> : null}
          <CopyRow label={t('amount')} value={amountForCopy(instructions.amount)} figure />
          <CopyRow label={t('reference')} value={instructions.reference} />
        </View>
      ) : null}

      {paypal ? (
        <View style={styles.section}>
          <AppText variant="headline" accessibilityRole="header">
            {t('paypalTitle')}
          </AppText>
          <Button label={t('paypalButton', { amount: money(instructions.amount) })} onPress={() => void openPaypal()} />
          {openFailed ? <Notice text={a('openFailed')} /> : null}
          <AppText variant="small" color="ombra45">
            {t('paypalNote')}
          </AppText>
        </View>
      ) : null}

      <View style={styles.notes}>
        <AppText variant="small" color="ombra70">
          {t('after')}
        </AppText>
        <AppText variant="small" color="ombra70">
          {t('cancellation', { days: data.freeCancellationDays })}
        </AppText>
        <AppText variant="small" color="ombra45">
          {t('direct')}
        </AppText>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  amounts: { gap: spacing.xs },
  amountRow: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.md },
  amountLabel: { flex: 1 },
  section: { gap: spacing.md },
  notes: { gap: spacing.sm, borderTopWidth: 1, borderTopColor: colors.ombra12, paddingTop: spacing.lg },
});
