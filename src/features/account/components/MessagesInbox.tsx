// L'elenco dei messaggi dietro le tre porte dell'account. Lo usano la rotta /messaggi e la sezione
// «Messaggi» del Profilo. Si aggiorna ogni 30 s mentre la schermata è a fuoco.
import { useRouter } from 'expo-router';

import { listConversations } from '@/api';
import { EmptyState, ErrorState, LoadingState } from '@/ui';

import { useRemote } from '../useRemote';
import { useText } from '../useText';
import { withVerifiedToken } from '../verifiedToken';
import { AccountGate } from './AccountGate';
import { ConversationList } from './ConversationList';
import type { User } from 'firebase/auth';

const LIST_REFRESH_MS = 30_000;

function Inbox({ user, onLoaded }: { user: User; onLoaded?: () => void }) {
  const router = useRouter();
  const t = useText();
  const list = useRemote(
    async () => {
      const conversations = await withVerifiedToken(() => listConversations('guest'));
      onLoaded?.();
      return conversations;
    },
    user.uid,
    LIST_REFRESH_MS
  );

  if (list.error && !list.data) return <ErrorState error={list.error} onRetry={() => void list.reload()} />;
  if (!list.data) return <LoadingState rows={3} />;
  if (list.data.length === 0) {
    return <EmptyState title={t('messages.title')} body={t('messages.emptyGuest')} actionLabel={t('app.account.stays.findHouse')} onAction={() => router.navigate('/')} />;
  }
  return <ConversationList conversations={list.data} />;
}

export function MessagesInbox({ onLoaded }: { onLoaded?: () => void }) {
  const t = useText();
  return (
    <AccountGate invite={{ title: t('app.account.invite.messagesTitle'), body: t('app.account.invite.messagesBody') }}>
      {(user) => <Inbox user={user} onLoaded={onLoaded} />}
    </AccountGate>
  );
}
