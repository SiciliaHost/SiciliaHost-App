// In cima alla chat: di quale richiesta o prenotazione si parla. Chiusa è una riga (stato e date);
// aperta mostra notti, ospiti, importi e i recapiti dell'host.
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { colors, fonts, spacing, touch } from '@/theme';
import { AppText, Button, Icon } from '@/ui';
import { nights, stayDetails, type ConversationView } from '@/site/messaging';

import { useDates, useText } from '../useText';

export function StayBar({ conversation }: { conversation: ConversationView }) {
  const dates = useDates();
  const t = useText();
  const [open, setOpen] = useState(false);
  const stay = stayDetails(conversation);
  const { booking, hostContact: contact } = conversation;
  const range = stay.checkIn && stay.checkOut ? dates.range(stay.checkIn, stay.checkOut) : null;
  const status = booking ? t(`messages.stay.status.${booking.status}`) : t('messages.stay.request');
  const toggleLabel = `${status}. ${range ?? t('messages.stay.noDates')}. ${t(open ? 'app.account.messages.hideDetails' : 'app.account.messages.showDetails')}`;

  return (
    <View style={styles.bar}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={toggleLabel}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((value) => !value)}
        style={styles.summary}
      >
        <View style={styles.summaryText}>
          <AppText variant="small" color={booking?.status === 'confirmed' ? 'verde' : 'soleScuro'} style={styles.status}>
            {status}
          </AppText>
          {range ? <AppText variant="date">{range}</AppText> : <AppText variant="small">{t('messages.stay.noDates')}</AppText>}
        </View>
        <View style={open ? styles.turned : undefined}>
          <Icon name="forward" color={colors.ombra45} />
        </View>
      </Pressable>
      {open ? (
        <View style={styles.details} accessibilityLabel={t('messages.stay.label')}>
          {stay.checkIn && stay.checkOut ? (
            <AppText>{t('messages.stay.nights', { count: nights(stay.checkIn, stay.checkOut) })}</AppText>
          ) : null}
          {stay.guests !== null ? <AppText>{t('messages.stay.guests', { count: stay.guests })}</AppText> : null}
          {booking && booking.totalPrice !== null ? (
            <AppText variant="price">
              {t('messages.stay.amounts', { total: dates.money(booking.totalPrice), deposit: dates.money(booking.depositAmount ?? 0) })}
            </AppText>
          ) : null}
          {contact ? (
            <View style={styles.contacts}>
              <AppText variant="small" color="ombra70">
                {contact.name ? t('messages.stay.contactOf', { name: contact.name }) : t('messages.stay.contact')}
              </AppText>
              {contact.phoneUrl ? (
                <Button variant="secondary" label={t('messages.stay.call', { phone: contact.phone ?? '' })} onPress={() => void Linking.openURL(contact.phoneUrl!)} />
              ) : null}
              {contact.whatsappUrl ? (
                <Button variant="secondary" label={t('messages.stay.whatsapp')} onPress={() => void Linking.openURL(contact.whatsappUrl!)} />
              ) : null}
            </View>
          ) : booking?.status !== 'confirmed' ? (
            <AppText variant="small" color="ombra70">
              {t('messages.stay.contactAfterConfirm')}
            </AppText>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: colors.calcePuro, borderBottomWidth: 1, borderBottomColor: colors.ombra12 },
  summary: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: touch.button, paddingHorizontal: spacing.gutter, paddingVertical: spacing.sm },
  summaryText: { flex: 1, gap: 2 },
  status: { fontFamily: fonts.bodyBold },
  turned: { transform: [{ rotate: '90deg' }] },
  details: { gap: spacing.sm, paddingHorizontal: spacing.gutter, paddingBottom: spacing.md },
  contacts: { gap: spacing.sm, marginTop: spacing.xs },
});
