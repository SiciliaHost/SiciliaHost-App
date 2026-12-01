// I messaggi di una chat, raggruppati per giorno di Roma. Scorre in fondo quando ne arrivano di
// nuovi, ma solo se chi legge era già in fondo (non lo si strappa da ciò che sta rileggendo).
import { useRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { groupByDay, type ChatMessage, type ConversationView } from '@/site/messaging';
import { colors, radius, spacing } from '@/theme';
import { AppText } from '@/ui';

import { dayKind, type PendingMessage } from '../chat';
import { useDates, useText } from '../useText';

function Bubble({ message, conversation }: { message: ChatMessage; conversation: ConversationView }) {
  const dates = useDates();
  const t = useText();
  if (message.from === 'system') {
    return (
      <AppText variant="small" color="ombra70" align="center">
        {message.text}
      </AppText>
    );
  }
  const mine = message.from === 'guest';
  const who = mine ? t('messages.you') : conversation.hostContact?.name || t('messages.host');
  const context = message.context;
  return (
    <View style={[styles.item, mine ? styles.mine : styles.theirs]}>
      {context?.checkIn && context.checkOut ? (
        <View style={styles.chip}>
          <AppText variant="date">
            {t('messages.requestChip', { from: dates.shortDay(context.checkIn), to: dates.shortDay(context.checkOut), guests: context.guests ?? 0 })}
          </AppText>
        </View>
      ) : null}
      <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleTheirs]}>
        <AppText color={mine ? 'calcePuro' : 'ombra'} selectable>
          {message.text}
        </AppText>
      </View>
      <AppText variant="small" color="ombra70">
        {who} · {dates.time(message.at)}
      </AppText>
    </View>
  );
}

export function MessageList({
  messages,
  pending,
  conversation,
  stickToEnd,
}: {
  messages: ChatMessage[];
  pending: PendingMessage[];
  conversation: ConversationView;
  /** Passa a un numero nuovo a ogni invio: porta in fondo anche chi aveva scorso in alto. */
  stickToEnd: number;
}) {
  const t = useText();
  const dates = useDates();
  const scroll = useRef<{ scrollToEnd(options?: { animated?: boolean }): void } | null>(null);
  const atEnd = useRef(true);
  const lastStick = useRef(stickToEnd);

  return (
    <ScrollView
      ref={(node) => {
        scroll.current = node;
      }}
      testID="chat-messages"
      accessibilityLabel={t('messages.threadLabel')}
      style={styles.fill}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      scrollEventThrottle={64}
      onScroll={(event) => {
        const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
        atEnd.current = contentSize.height - (contentOffset.y + layoutMeasurement.height) < 120;
      }}
      onContentSizeChange={() => {
        if (lastStick.current !== stickToEnd) {
          lastStick.current = stickToEnd;
          atEnd.current = true;
        }
        if (atEnd.current) scroll.current?.scrollToEnd({ animated: false });
      }}
    >
      {groupByDay(messages).map((group) => {
        const kind = dayKind(group.day);
        return (
          <View key={group.day} style={styles.group}>
            <AppText variant="small" color="ombra70" align="center">
              {kind === 'today' ? t('messages.today') : kind === 'yesterday' ? t('messages.yesterday') : dates.longDay(group.day)}
            </AppText>
            {group.messages.map((message) => (
              <Bubble key={message.id} message={message} conversation={conversation} />
            ))}
          </View>
        );
      })}
      {pending.map((item) => (
        <View key={item.key} style={[styles.item, styles.mine, styles.sending]} accessibilityLabel={`${item.text}. ${t('messages.sending')}`}>
          <View style={[styles.bubble, styles.bubbleMine]}>
            <AppText color="calcePuro">{item.text}</AppText>
          </View>
          <AppText variant="small" color="ombra70">
            {t('messages.you')} · {t('messages.sending')}
          </AppText>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { gap: spacing.lg, padding: spacing.gutter },
  group: { gap: spacing.sm },
  item: { gap: 2, maxWidth: '85%' },
  mine: { alignSelf: 'flex-end', alignItems: 'flex-end' },
  theirs: { alignSelf: 'flex-start', alignItems: 'flex-start' },
  sending: { opacity: 0.7 },
  bubble: { borderRadius: radius.soft, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  bubbleMine: { backgroundColor: colors.ombra },
  bubbleTheirs: { backgroundColor: colors.calcePuro, borderWidth: 1, borderColor: colors.ombra12 },
  chip: { borderWidth: 1, borderColor: colors.sole, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 2, marginBottom: spacing.xs },
});
