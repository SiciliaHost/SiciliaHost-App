// «Disponibilità»: le notti occupate, il prezzo di ogni notte libera, date e ospiti, e subito
// sotto l'anteprima del prezzo con «Prenota».
import { StyleSheet, View } from 'react-native';

import type { BlockedNights, PropertyDetail } from '@/api';
import { colors, radius, spacing } from '@/theme';
import { AppText, Button } from '@/ui';

import { nightlyPrice } from '../calendar';
import { useT } from '../i18n';
import type { Stay } from '../params';
import type { Loaded } from '../useLoad';
import { BookingSummary } from './BookingSummary';
import { GuestStepper } from './GuestStepper';
import { RangeCalendar } from './RangeCalendar';
import { MAX_SEARCH_GUESTS } from './SearchSheet';

export interface AvailabilityPanelProps {
  property: PropertyDetail;
  availability: Loaded<BlockedNights[]>;
  stay: Stay;
  today: string;
  /** Le date cercate non erano libere e sono state tolte. */
  datesDropped: boolean;
  onDates: (checkIn: string, checkOut: string) => void;
  onGuests: (guests: number) => void;
  onBook: () => void;
}

export function AvailabilityPanel({ property, availability, stay, today, datesDropped, onDates, onGuests, onBook }: AvailabilityPanelProps) {
  const t = useT('propertyPage.calendar');
  const common = useT('app.core.common');
  const a = useT('app.explore.house');
  const blocked = availability.status === 'ready' ? availability.data : undefined;

  return (
    <>
      {availability.status === 'loading' ? (
        <AppText variant="small" color="ombra70" accessibilityLiveRegion="polite">
          {t('loading')}
        </AppText>
      ) : null}
      {availability.status === 'error' ? (
        <View style={styles.notice} accessibilityLiveRegion="polite">
          <AppText variant="small">{t('error')}</AppText>
          <Button label={common('retry')} variant="link" onPress={availability.retry} />
        </View>
      ) : null}
      {datesDropped ? (
        <View style={styles.notice} accessibilityLiveRegion="polite">
          <AppText variant="small">{a('datesDropped')}</AppText>
        </View>
      ) : null}

      <RangeCalendar
        today={today}
        checkIn={stay.checkIn ?? ''}
        checkOut={stay.checkOut ?? ''}
        onChange={onDates}
        blocked={blocked}
        priceFor={(date) => nightlyPrice(date, property, stay.guests)}
      />

      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={styles.dotFree} />
          <AppText variant="caption" color="ombra70">
            {t('legendFree')}
          </AppText>
        </View>
        <View style={styles.legendItem}>
          <AppText variant="caption" color="coralloFondo" style={styles.struck}>
            {t('legendTaken')}
          </AppText>
        </View>
        <View style={styles.legendItem}>
          <View style={styles.dotChosen} />
          <AppText variant="caption" color="ombra70">
            {t('legendSelected')}
          </AppText>
        </View>
      </View>

      <GuestStepper value={stay.guests ?? 0} onChange={onGuests} max={property.maxGuests ?? MAX_SEARCH_GUESTS} />
      <BookingSummary property={property} stay={stay} today={today} onBook={onBook} />
    </>
  );
}

const styles = StyleSheet.create({
  notice: { padding: spacing.md, borderRadius: radius.window, backgroundColor: colors.soleVelo },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.lg },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dotFree: { width: 12, height: 12, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.ombra45 },
  dotChosen: { width: 12, height: 12, borderRadius: radius.pill, backgroundColor: colors.corallo },
  struck: { textDecorationLine: 'line-through' },
});
