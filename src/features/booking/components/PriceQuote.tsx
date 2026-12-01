// L'anteprima del prezzo, come una ricevuta: una riga per tariffa, le pulizie, il totale
// stimato e la caparra. È indicativa: lo dice la nota sotto.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { DEPOSIT_PERCENT } from '@/site/bookingPolicy';
import { colors, spacing } from '@/theme';
import { AppText } from '@/ui';

import { useMoney, useT } from '../format';
import type { Quote } from '../logic/quote';
import { TicketText } from './TicketText';

function Row({ label, amount, strong = false }: { label: ReactNode; amount: string; strong?: boolean }) {
  return (
    <View style={styles.row} accessible>
      <View style={styles.label}>{typeof label === 'string' ? <AppText variant={strong ? 'bodyStrong' : 'body'} color={strong ? 'ombra' : 'ombra70'}>{label}</AppText> : label}</View>
      <AppText variant={strong ? 'price' : 'date'}>{amount}</AppText>
    </View>
  );
}

export function PriceQuote({ quote }: { quote: Quote }) {
  const t = useT('bookingWidget');
  const money = useMoney();
  return (
    <View style={styles.box}>
      {quote.lines.map((line) => {
        const text = t('previewNightsLine', { nights: line.nights, rate: line.rate });
        return (
          <Row
            key={`${line.rate}-${line.originalRate ?? ''}`}
            amount={money(line.amount)}
            label={
              <View>
                <TicketText text={text} figures={[money(line.rate)]} color="ombra70" />
                {line.originalRate !== undefined ? (
                  <AppText variant="date" color="ombra45" style={styles.struck}>
                    {money(line.originalRate)}
                  </AppText>
                ) : null}
              </View>
            }
          />
        );
      })}
      {quote.cleaningFee > 0 ? <Row label={t('previewCleaning')} amount={money(quote.cleaningFee)} /> : null}
      <View style={styles.total}>
        <Row label={t('previewTotalLabel')} amount={money(quote.total)} strong />
      </View>
      <Row label={t('previewDeposit', { percent: DEPOSIT_PERCENT })} amount={money(quote.deposit)} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  label: { flex: 1 },
  total: { borderTopWidth: 1, borderTopColor: colors.ombra25, paddingTop: spacing.sm },
  struck: { textDecorationLine: 'line-through' },
});
