// (tabs)/soggiorni — scheda principale: niente intestazione, il titolo è la prima riga.
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';

import { listMyBookings } from '@/api';
import { colors, spacing } from '@/theme';
import { AppText, EmptyState, ErrorState, LoadingState, Screen } from '@/ui';

import { romeToday } from '../dates';
import { isHubOpen, splitStays } from '../stays';
import { useRemote } from '../useRemote';
import { useText } from '../useText';
import { withVerifiedToken } from '../verifiedToken';
import { AccountGate } from './AccountGate';
import { RedeemCode } from './RedeemCode';
import { StayRow } from './StayRow';
import type { User } from 'firebase/auth';
import type { MyBooking } from '@/site/firebaseTypes';

function Stays({ user }: { user: User }) {
  const router = useRouter();
  const t = useText();
  const stays = useRemote(() => withVerifiedToken(listMyBookings), user.uid);
  const today = romeToday();

  if (stays.error && !stays.data) return <ErrorState error={stays.error} onRetry={() => void stays.reload()} />;
  if (!stays.data) return <LoadingState rows={2} />;

  const { current, past } = splitStays(stays.data, today);
  const row = (booking: MyBooking) => <StayRow key={booking.id} booking={booking} hubOpen={isHubOpen(booking, today)} />;

  return (
    <>
      {stays.data.length === 0 ? (
        <EmptyState
          title={t('profile.bookingsEmpty')}
          actionLabel={t('app.account.stays.findHouse')}
          onAction={() => router.navigate('/')}
        />
      ) : (
        <>
          <View style={styles.list}>
            {current.length > 0 ? current.map(row) : <AppText color="ombra70">{t('app.account.stays.upcomingEmpty')}</AppText>}
          </View>
          {past.length > 0 ? (
            <View style={styles.list}>
              <AppText variant="headline" accessibilityRole="header">
                {t('app.account.stays.past')}
              </AppText>
              {past.map(row)}
            </View>
          ) : null}
        </>
      )}
      <RedeemCode onRedeemed={() => void stays.reload()} />
    </>
  );
}

export function StaysView({ testID }: { testID: string }) {
  const t = useText();
  const [refreshing, setRefreshing] = useState(false);
  // Il tiro verso il basso rilegge: la chiave cambia e `Stays` si rimonta.
  const [round, setRound] = useState(0);
  const refresh = () => {
    setRefreshing(true);
    setRound((value) => value + 1);
    setTimeout(() => setRefreshing(false), 600);
  };

  return (
    <Screen
      testID={testID}
      scroll
      scrollProps={{
        refreshControl: <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.ombra} colors={[colors.ombra]} />,
      }}
    >
      <AppText variant="title" accessibilityRole="header">
        {t('app.account.stays.title')}
      </AppText>
      <AccountGate invite={{ title: t('app.account.invite.staysTitle'), body: t('app.account.invite.staysBody') }}>
        {(user) => <Stays key={`${user.uid}:${round}`} user={user} />}
      </AccountGate>
    </Screen>
  );
}

const styles = StyleSheet.create({ list: { gap: spacing.md } });
