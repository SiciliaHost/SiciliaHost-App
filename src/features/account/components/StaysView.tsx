// «I miei soggiorni»: la rotta `/miei-soggiorni` (`StaysScreen`, con l'intestazione e la freccia, si
// apre dal Profilo e dai link a una prenotazione). `StaysView` da sola ha il titolo come prima riga.
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';

import { listMyBookings } from '@/api';
import { colors, spacing } from '@/theme';
import { AppText, EmptyState, ErrorState, Header, LoadingState, Screen } from '@/ui';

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

function Stays({ user, reloadRef }: { user: User; reloadRef: RefObject<(() => Promise<void>) | null> }) {
  const router = useRouter();
  const t = useText();
  const stays = useRemote(() => withVerifiedToken(listMyBookings), user.uid);
  const today = romeToday();
  // La schermata tira-per-aggiornare chiama questa funzione: i dati restano a video mentre si rilegge.
  useEffect(() => {
    reloadRef.current = stays.reload;
    return () => {
      reloadRef.current = null;
    };
  });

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
          onAction={() => router.navigate('/soggiorni')}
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

/** La rotta `/miei-soggiorni`: intestazione con la freccia, senza il titolo ripetuto nel contenuto. */
export function StaysScreen() {
  const t = useText();
  return <StaysView testID="route:miei-soggiorni" header={<Header title={t('app.account.stays.title')} />} />;
}

export function StaysView({ testID, header }: { testID: string; header?: ReactNode }) {
  const t = useText();
  const [refreshing, setRefreshing] = useState(false);
  const reloadRef = useRef<(() => Promise<void>) | null>(null);
  const refresh = async () => {
    setRefreshing(true);
    try {
      await reloadRef.current?.();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <Screen
      testID={testID}
      header={header}
      scroll
      scrollProps={{
        refreshControl: <RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={colors.ombra} colors={[colors.ombra]} />,
      }}
    >
      {header ? null : (
        <AppText variant="title" accessibilityRole="header">
          {t('app.account.stays.title')}
        </AppText>
      )}
      <AccountGate invite={{ title: t('app.account.invite.staysTitle'), body: t('app.account.invite.staysBody') }}>
        {(user) => <Stays key={user.uid} user={user} reloadRef={reloadRef} />}
      </AccountGate>
    </Screen>
  );
}

const styles = StyleSheet.create({ list: { gap: spacing.md } });
