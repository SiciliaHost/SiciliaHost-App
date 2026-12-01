// L'anteprima del prezzo (indicativa: vale l'importo del server) con «Prenota», l'unico invito
// corallo della scheda, e «Scrivi all'host».
import { StyleSheet, View } from 'react-native';

import type { PropertyDetail } from '@/api';
import { useLanguage } from '@/i18n';
import { DEPOSIT_PERCENT } from '@/site/bookingPolicy';
import { cardNightlyPrice } from '@/site/cardPrice';
import { colors, spacing } from '@/theme';
import { AppText, Button, Card } from '@/ui';

import { dateSpan } from '../dates';
import { stayPreview } from '../house';
import { useT } from '../i18n';
import type { Stay } from '../params';
import { FromPrice } from './FromPrice';

export interface BookingSummaryProps {
  property: PropertyDetail;
  stay: Stay;
  today: string;
  onBook: () => void;
  onMessage?: () => void;
  /** Solo senza date: porta al calendario. */
  onPickDates?: () => void;
}

export function BookingSummary({ property, stay, today, onBook, onMessage, onPickDates }: BookingSummaryProps) {
  const { language } = useLanguage();
  const booking = useT('propertyPage.booking');
  const widget = useT('bookingWidget');
  const nights = useT('searchBar');
  const contact = useT('propertyPage.contact');
  const honesty = useT('priceHonesty');
  const a = useT('app.explore.house');
  const preview = stayPreview(property, stay);

  const row = (label: string, amount: number, strong = false) => (
    <View key={label} style={styles.row}>
      <AppText variant={strong ? 'bodyStrong' : 'small'} color={strong ? 'ombra' : 'ombra70'} style={styles.label}>
        {label}
      </AppText>
      <AppText variant={strong ? 'price' : 'date'}>{widget('previewAmount', { amount })}</AppText>
    </View>
  );

  return (
    <Card testID="booking-summary">
      {preview ? (
        <View style={styles.lines}>
          <AppText variant="date">{dateSpan(stay.checkIn!, stay.checkOut, language)}</AppText>
          <AppText variant="small" color="ombra70">
            {[nights('nights', { nights: preview.nights }), stay.guests ? nights('guestsCount', { count: stay.guests }) : null]
              .filter(Boolean)
              .join(' · ')}
          </AppText>
          {preview.nightLines.map((line) =>
            row(widget('previewNightsLine', { nights: line.nights, rate: line.rate }), Math.round(line.nights * line.rate * 100) / 100)
          )}
          {preview.cleaningFee > 0 ? row(widget('previewCleaning'), preview.cleaningFee) : null}
          <View style={styles.total}>{row(widget('previewTotalLabel'), preview.total, true)}</View>
          {row(widget('previewDeposit', { percent: DEPOSIT_PERCENT }), Math.round(preview.total * DEPOSIT_PERCENT) / 100)}
        </View>
      ) : (
        <FromPrice {...cardNightlyPrice(property, stay.guests, stay.checkIn || today)} />
      )}
      <Button label={booking('book')} onPress={onBook} />
      {onPickDates && !preview ? <Button label={booking('pickDates')} variant="secondary" onPress={onPickDates} /> : null}
      {onMessage ? <Button label={contact('title')} variant="secondary" onPress={onMessage} /> : null}
      <AppText variant="small" color="ombra70">
        {a('priceNote')}
      </AppText>
      <AppText variant="small" color="ombra45">
        {honesty('short')}
      </AppText>
      {property.fees?.touristTax ? (
        <AppText variant="small" color="ombra45">
          {booking('touristTaxNote', { amount: property.fees.touristTax.perPersonPerNight })}
        </AppText>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  lines: { gap: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  label: { flex: 1 },
  total: { borderTopWidth: 1, borderTopColor: colors.ombra12, paddingTop: spacing.xs, marginTop: spacing.xs },
});
