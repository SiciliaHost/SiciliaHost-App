// prenotazione-inviata: la richiesta è partita e aspetta la conferma dell'host (booking-requested
// del sito). Nessun addebito: lo si dice chiaro.
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet } from 'react-native';

import { spacing } from '@/theme';
import { AppText, Button, Header, Screen } from '@/ui';

import { FunnelCard } from '../components/FunnelCard';
import { useT } from '../format';
import { firstParam } from '../logic/params';

export const REQUEST_SENT_TEST_ID = 'route:prenotazione-inviata';

export function RequestSentScreen() {
  const t = useT('bookingRequested');
  const a = useT('app.booking.sent');
  const home = useT('depositPayment');
  const router = useRouter();
  const { email } = useLocalSearchParams<{ email?: string }>();
  const checkEmail = firstParam(email) === '1';

  return (
    <Screen testID={REQUEST_SENT_TEST_ID} scroll header={<Header />} contentStyle={styles.content}>
      <FunnelCard title={t('title')}>
        <AppText>{t('body')}</AppText>
        {checkEmail ? <AppText>{a('checkEmail')}</AppText> : null}
      </FunnelCard>
      <Button label={home('backToHome')} onPress={() => router.replace('/')} />
      <Button variant="secondary" label={a('stays')} onPress={() => router.push('/miei-soggiorni')} />
    </Screen>
  );
}

const styles = StyleSheet.create({ content: { gap: spacing.lg } });
