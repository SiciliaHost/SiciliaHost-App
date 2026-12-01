// messaggi/[id] — la chat con un host. Si rilegge ogni 8 s mentre la schermata è a fuoco.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAuth } from '@/auth';
import { useLanguage } from '@/i18n';
import { localizedText } from '@/site/localizedText';
import { spacing } from '@/theme';
import { ErrorState, Header, LoadingState, Screen } from '@/ui';

import { useChat } from '../useChat';
import { useText } from '../useText';
import { Composer } from './Composer';
import { MessageList } from './MessageList';
import { SignInInvite } from './SignInInvite';
import { StayBar } from './StayBar';
import { VerifyEmailNotice } from './VerifyEmailNotice';

export function ChatView({ testID, conversationId }: { testID: string; conversationId: string }) {
  const { user, loading, emailVerified } = useAuth();
  const { language } = useLanguage();
  const t = useText();
  const ready = !!user && emailVerified;
  const { state, setDraft, send, retry } = useChat(ready ? conversationId : null);
  const [stick, setStick] = useState(0);

  const title = state.conversation ? localizedText(state.conversation.propertyTitle, language) : t('messages.title');

  let body;
  if (loading) body = <LoadingState rows={2} style={styles.pad} />;
  else if (!user) {
    body = (
      <View style={styles.pad}>
        <SignInInvite title={t('app.account.invite.messagesTitle')} body={t('app.account.invite.messagesBody')} />
      </View>
    );
  } else if (!emailVerified) {
    body = (
      <View style={styles.pad}>
        <VerifyEmailNotice />
      </View>
    );
  } else if (state.status === 'error') {
    body = <ErrorState error={state.error} onRetry={() => void retry()} />;
  } else if (state.status === 'loading' || !state.conversation) {
    body = <LoadingState rows={2} style={styles.pad} />;
  } else {
    body = (
      <>
        <StayBar conversation={state.conversation} />
        <MessageList messages={state.messages} pending={state.pending} conversation={state.conversation} stickToEnd={stick} />
        <Composer
          draft={state.draft}
          onChangeDraft={setDraft}
          error={state.sendError}
          onSend={() => {
            setStick((value) => value + 1);
            void send();
          }}
        />
      </>
    );
  }

  return (
    <Screen testID={testID} flush header={<Header title={title} />} contentStyle={styles.screen}>
      {body}
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { gap: 0, paddingTop: 0, paddingBottom: 0 },
  pad: { padding: spacing.gutter },
});
