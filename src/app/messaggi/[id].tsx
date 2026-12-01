import { useLocalSearchParams } from 'expo-router';

import { useAuth } from '@/auth';
import { ChatView } from '@/features/account/components/ChatView';

export default function MessaggiIdScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  // Una chat per conversazione e per utente: cambiando uno dei due lo stato riparte da zero.
  return <ChatView key={`${user?.uid ?? '-'}:${id}`} testID="route:messaggi/[id]" conversationId={String(id)} />;
}
