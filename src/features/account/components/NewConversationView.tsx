// messaggi/nuovo?casa=<id> — il primo messaggio all'host di una casa. Ci si arriva dalla scheda
// casa (anche con `checkIn`, `checkOut`, `guests`) e da «I miei soggiorni» (con `prenotazione`).
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { getPropertyDetail } from '@/api';
import { useAuth } from '@/auth';
import { useLanguage } from '@/i18n';
import { localizedText } from '@/site/localizedText';
import { MAX_TEXT } from '@/site/messaging';
import { spacing } from '@/theme';
import { AppText, Button, Card, EmptyState, Header, Input, Screen } from '@/ui';

import { newConversationParams } from '../chat';
import { useNewConversation } from '../useNewConversation';
import { useRemote } from '../useRemote';
import { useDates, useText } from '../useText';
import { Cover, Notice } from './parts';
import { SignInInvite } from './SignInInvite';
import { VerifyEmailNotice } from './VerifyEmailNotice';

export function NewConversationView({ testID }: { testID: string }) {
  const raw = useLocalSearchParams<Record<string, string | string[]>>();
  const router = useRouter();
  const { user, loading, emailVerified } = useAuth();
  const { language } = useLanguage();
  const dates = useDates();
  const t = useText();
  const params = newConversationParams(raw);
  const ready = !!user && emailVerified && params !== null;
  const form = useNewConversation(params, language, user?.displayName ?? null);
  // Il nome della casa è un di più: se non si carica, il messaggio si scrive lo stesso.
  const house = useRemote(() => getPropertyDetail(params!.propertyId), ready ? params!.propertyId : null);

  async function send() {
    const id = await form.submit();
    if (id) router.replace(`/messaggi/${encodeURIComponent(id)}` as never);
  }

  let body;
  if (!params) {
    body = (
      <EmptyState
        title={t('app.account.messages.noHouseTitle')}
        body={t('app.account.messages.noHouseBody')}
        actionLabel={t('app.account.stays.findHouse')}
        onAction={() => router.navigate('/soggiorni')}
      />
    );
  } else if (loading) {
    body = null;
  } else if (!user) {
    body = <SignInInvite title={t('app.account.invite.messagesTitle')} body={t('app.account.invite.messagesBody')} />;
  } else if (!emailVerified) {
    body = <VerifyEmailNotice />;
  } else {
    const detail = house.data;
    body = (
      <View style={styles.form}>
        {detail ? (
          <Card>
            <View style={styles.house}>
              <Cover uri={detail.photos[0]} />
              <View style={styles.houseText}>
                <AppText variant="cardTitle" numberOfLines={2}>
                  {localizedText(detail.title, language)}
                </AppText>
                <AppText variant="small" color="ombra70">
                  {detail.zone}
                </AppText>
              </View>
            </View>
          </Card>
        ) : null}
        {params.bookingId ? (
          <AppText color="ombra70">{t('messages.aboutBooking')}</AppText>
        ) : params.checkIn && params.checkOut ? (
          <View accessible>
            <AppText variant="date">
              {t('messages.requestChip', { from: dates.shortDay(params.checkIn), to: dates.shortDay(params.checkOut), guests: params.guests ?? 0 })}
            </AppText>
          </View>
        ) : params.guests ? (
          <AppText>{t('messages.stay.guests', { count: params.guests })}</AppText>
        ) : null}
        <Input
          label={t('messages.draftLabel')}
          placeholder={t('messages.firstPlaceholder')}
          value={form.text}
          onChangeText={form.setText}
          multiline
          maxLength={MAX_TEXT}
          hint={t('app.account.messages.firstHint')}
        />
        <Notice text={form.error ? t(`messages.errors.${form.error}`) : null} />
        <Button label={t('messages.send')} onPress={() => void send()} loading={form.sending} disabled={form.text.trim() === ''} />
      </View>
    );
  }

  return (
    <Screen testID={testID} scroll header={<Header title={t('app.core.routes.newConversation')} />}>
      {body}
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.lg },
  house: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  houseText: { flex: 1, gap: 2 },
});
