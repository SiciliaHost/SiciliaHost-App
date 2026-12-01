// messaggi — l'elenco delle conversazioni (secondo livello, con la freccia).
import { useRef, useState } from 'react';
import { RefreshControl } from 'react-native';

import { colors } from '@/theme';
import { Header, Screen } from '@/ui';

import { useText } from '../useText';
import { MessagesInbox } from './MessagesInbox';

export function MessagesView({ testID }: { testID: string }) {
  const t = useText();
  const [refreshing, setRefreshing] = useState(false);
  // L'elenco espone la sua funzione di ricarica: i dati restano a video mentre si rilegge.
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
      scroll
      header={<Header title={t('messages.title')} />}
      scrollProps={{
        refreshControl: <RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={colors.ombra} colors={[colors.ombra]} />,
      }}
    >
      <MessagesInbox reloadRef={reloadRef} />
    </Screen>
  );
}
