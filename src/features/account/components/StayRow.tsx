// Un soggiorno: la casa, le date, lo stato. Se il Guest Hub è aperto la scheda lo apre; sempre
// disponibile «Scrivi all'host» (tranne per le annullate). Due aree toccabili vicine, non annidate.
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { useLanguage } from '@/i18n';
import { localizedText } from '@/site/localizedText';
import type { MyBooking } from '@/site/firebaseTypes';
import { colors, fonts, spacing } from '@/theme';
import { AppText, Button, Card, Icon, PressableScale } from '@/ui';

import { hubHref, writeHostHref } from '../stays';
import { useDates, useText } from '../useText';
import { Cover } from './parts';

export function StayRow({ booking, hubOpen }: { booking: MyBooking; hubOpen: boolean }) {
  const router = useRouter();
  const { language } = useLanguage();
  const dates = useDates();
  const t = useText();
  const house = localizedText(booking.property.title, language);
  const status = t(`profile.status.${booking.status}`);
  const range = dates.range(booking.checkIn, booking.checkOut);
  // Gli stati che aspettano qualcosa dall'ospite o dall'host hanno il colore degli avvisi.
  const waiting = booking.status === 'pending_payment' || booking.status === 'awaiting_confirmation' || booking.status === 'conflict';

  const summary = (
    <View style={styles.summary}>
      <Cover uri={booking.property.coverPhoto} />
      <View style={styles.text}>
        <AppText variant="cardTitle" numberOfLines={2}>
          {house}
        </AppText>
        <AppText variant="small" color="ombra70" numberOfLines={1}>
          {booking.property.zone}
        </AppText>
        <AppText variant="date">{range}</AppText>
        <AppText variant="small" color={waiting ? 'soleScuro' : 'ombra70'} style={styles.status}>
          {status}
        </AppText>
      </View>
      {hubOpen ? <Icon name="forward" color={colors.ombra45} /> : null}
    </View>
  );

  return (
    <Card testID={`stay:${booking.id}`}>
      {hubOpen ? (
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={`${t('app.account.stays.openHubFor', { house })}. ${range}. ${status}`}
          accessibilityHint={t('profile.openGuestHub')}
          scaleTo={0.98}
          onPress={() => router.push(hubHref(booking) as never)}
        >
          {summary}
        </PressableScale>
      ) : (
        <View accessible accessibilityLabel={`${house}. ${range}. ${status}`}>
          {summary}
        </View>
      )}
      {booking.status !== 'cancelled' ? (
        <Button
          variant="link"
          label={t('profile.writeHost')}
          accessibilityHint={t('app.account.stays.writeHostFor', { house })}
          onPress={() => router.push(writeHostHref(booking) as never)}
          style={styles.link}
        />
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  summary: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  text: { flex: 1, gap: 2 },
  status: { fontFamily: fonts.bodyBold },
  link: { alignSelf: 'flex-start' },
});
