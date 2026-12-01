// messaggi — l'elenco delle conversazioni (secondo livello, con la freccia).
import { useState } from 'react';
import { RefreshControl } from 'react-native';

import { colors } from '@/theme';
import { Header, Screen } from '@/ui';

import { useText } from '../useText';
import { MessagesInbox } from './MessagesInbox';

export function MessagesView({ testID }: { testID: string }) {
  const t = useText();
  const [refreshing, setRefreshing] = useState(false);
  // Il tiro verso il basso rimonta l'elenco, che si rilegge da capo.
  const [round, setRound] = useState(0);
  return (
    <Screen
      testID={testID}
      scroll
      header={<Header title={t('messages.title')} />}
      scrollProps={{
        refreshControl: (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              setRound((value) => value + 1);
              setTimeout(() => setRefreshing(false), 600);
            }}
            tintColor={colors.ombra}
            colors={[colors.ombra]}
          />
        ),
      }}
    >
      <MessagesInbox key={round} />
    </Screen>
  );
}
