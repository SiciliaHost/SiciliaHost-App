// Le due porte del Guest Hub: con codice o link («il link è l'accesso») e da un mio soggiorno.
import { useRouter } from 'expo-router';

import { useAuth } from '@/auth';
import { EmptyState, Header, LoadingState, Screen } from '@/ui';

import { useT } from '../useT';
import { GuestHubView } from './GuestHubView';
import { useGuestHub, useMyGuestHub } from './useGuestHub';

export function GuestCodeHub({ testID, code }: { testID: string; code: string }) {
  const hub = useGuestHub(code);
  return <GuestHubView testID={testID} state={hub.state} onRetry={hub.reload} />;
}

export function MyStayHub({ testID, bookingId }: { testID: string; bookingId: string }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const t = useT('app.events.hub');

  if (user) return <SignedInHub testID={testID} bookingId={bookingId} uid={user.uid} />;

  return (
    <Screen testID={testID} scroll header={<Header title={t('title')} />}>
      {loading ? (
        <LoadingState rows={2} />
      ) : (
        <EmptyState
          title={t('signInTitle')}
          body={t('signInBody')}
          actionLabel={t('signInAction')}
          onAction={() => router.push('/accedi')}
        />
      )}
    </Screen>
  );
}

function SignedInHub({ testID, bookingId, uid }: { testID: string; bookingId: string; uid: string }) {
  const { refreshUser } = useAuth();
  const hub = useMyGuestHub(bookingId, uid);

  // «Riprova» rinnova prima il token: dopo la verifica dell'email quello vecchio dà ancora
  // «email-not-verified» (specifica §9-bis).
  const retry = () => {
    void refreshUser()
      .catch(() => null)
      .then(hub.reload);
  };

  return <GuestHubView testID={testID} state={hub.state} onRetry={retry} />;
}
