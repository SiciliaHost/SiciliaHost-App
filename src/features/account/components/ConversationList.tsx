// Elenco delle conversazioni con gli host. Righe in un solo elenco con filetti.
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { useLanguage } from '@/i18n';
import { localizedText } from '@/site/localizedText';
import { stayDetails, type ConversationView } from '@/site/messaging';
import { colors, radius, spacing, touch } from '@/theme';
import { AppText } from '@/ui';

import { useDates, useText } from '../useText';
import { Cover, ListGroup } from './parts';

function ConversationRow({ conversation }: { conversation: ConversationView }) {
  const router = useRouter();
  const { language } = useLanguage();
  const dates = useDates();
  const t = useText();
  const house = localizedText(conversation.propertyTitle, language);
  const stay = stayDetails(conversation);
  const last = conversation.lastMessage;
  const range = stay.checkIn && stay.checkOut ? dates.range(stay.checkIn, stay.checkOut) : null;
  const preview = last ? `${last.from === 'guest' ? `${t('messages.you')}: ` : ''}${last.text}` : '';
  const label = [conversation.unread ? t('messages.unread') : null, house, range, preview].filter(Boolean).join('. ');

  return (
    <Pressable
      testID={`conversation:${conversation.id}`}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => router.push(`/messaggi/${encodeURIComponent(conversation.id)}` as never)}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Cover uri={conversation.coverPhoto} />
      <View style={styles.text}>
        <View style={styles.top}>
          <AppText variant={conversation.unread ? 'bodyStrong' : 'body'} numberOfLines={1} style={styles.title}>
            {house}
          </AppText>
          {last ? (
            <AppText variant="small" color="ombra70">
              {dates.instantDay(last.at)}
            </AppText>
          ) : null}
        </View>
        {range ? <AppText variant="date">{range}</AppText> : null}
        {preview ? (
          <AppText variant="small" color="ombra70" numberOfLines={2}>
            {preview}
          </AppText>
        ) : null}
      </View>
      {conversation.unread ? <View style={styles.dot} /> : null}
    </Pressable>
  );
}

export function ConversationList({ conversations }: { conversations: ConversationView[] }) {
  const t = useText();
  return (
    <ListGroup label={t('messages.listLabel')}>
      {conversations.map((conversation) => (
        <ConversationRow key={conversation.id} conversation={conversation} />
      ))}
    </ListGroup>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: touch.button + 16,
    padding: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.ombra12,
  },
  pressed: { backgroundColor: colors.ombra12 },
  text: { flex: 1, gap: 2 },
  top: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm },
  title: { flex: 1 },
  // L'indicatore delle non lette è il sole (informa), non il corallo (che chiede un'azione).
  dot: { width: 10, height: 10, borderRadius: radius.pill, backgroundColor: colors.sole },
});
