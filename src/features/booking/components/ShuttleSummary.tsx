// Le corse di navetta chieste con la prenotazione (si pagano all'autista, fuori dalla caparra).
import { StyleSheet, View } from 'react-native';

import type { ShuttleRequest } from '@/site/shuttle';
import { spacing } from '@/theme';
import { AppText } from '@/ui';

import { useMoney, useT } from '../format';
import { TicketText } from './TicketText';

export function ShuttleSummary({ shuttle }: { shuttle: ShuttleRequest | null | undefined }) {
  const t = useT('shuttle');
  const money = useMoney();
  if (!shuttle || shuttle.trips.length === 0) return null;
  return (
    <View style={styles.box}>
      <AppText variant="bodyStrong">{t('summaryTitle')}</AppText>
      {shuttle.trips.map((trip) => (
        <TicketText
          key={trip.direction}
          variant="small"
          color="ombra70"
          text={[
            t(`direction.${trip.direction}`),
            t(`airport.${trip.airport}`),
            trip.time ?? t('timeUnknown'),
            t(trip.estimated ? 'priceFrom' : 'price', { amount: trip.price }),
          ].join(' · ')}
          figures={[...(trip.time ? [trip.time] : []), money(trip.price)]}
        />
      ))}
      <AppText variant="small" color="ombra45">
        {t('payDriver')}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({ box: { gap: spacing.xs } });
