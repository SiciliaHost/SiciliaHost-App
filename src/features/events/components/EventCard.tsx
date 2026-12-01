// La scheda di un evento, registro incorniciato come sul sito: locandina a sinistra con il
// bollino della data, a destra titolo, luogo e (se dura più giorni) l'intervallo.
import { useRouter } from 'expo-router';
import { Image, StyleSheet, View } from 'react-native';

import { useLanguage } from '@/i18n';
import type { PublicEvent } from '@/site/api';
import { formatEventDateBadge, formatEventDateRange, formatEventShortDate, romeCalendarDay } from '@/site/eventDate';
import { localizedText } from '@/site/localizedText';
import { colors, radius, spacing } from '@/theme';
import { AppText, Card, Icon } from '@/ui';

import { elidesUntil } from '../list/eventsModel';
import { useT } from '../useT';

/** `running`: l'evento è in corso, al posto dell'intervallo si dice fino a quando. */
export function EventCard({ event, running = false }: { event: PublicEvent; running?: boolean }) {
  const router = useRouter();
  const { language } = useLanguage();
  const events = useT('events');
  const cardTexts = useT('eventCard');

  const title = localizedText(event.title, language);
  const venue = event.venueName || cardTexts('genericVenue');
  const badge = formatEventDateBadge(event.startAt, language);
  const multiDay = romeCalendarDay(event.startAt) !== romeCalendarDay(event.endAt);
  const endLabel = new Intl.DateTimeFormat(language, { day: 'numeric', month: 'short', timeZone: 'Europe/Rome' }).format(
    new Date(event.endAt)
  );
  const when = running
    ? events('until', { date: endLabel, elide: elidesUntil(event.endAt) ? 'yes' : 'no' })
    : multiDay
      ? formatEventDateRange(event.startAt, event.endAt, language)
      : null;

  return (
    <Card
      framed
      onPress={() => router.push(`/eventi/${encodeURIComponent(event.id)}`)}
      accessibilityLabel={[title, when ?? formatEventShortDate(event.startAt, event.endAt, language), venue].join(', ')}
      style={styles.card}
    >
      <View style={styles.poster}>
        {event.posterUrl ? (
          <Image source={{ uri: event.posterUrl }} style={StyleSheet.absoluteFill} resizeMode="cover" />
        ) : (
          <View style={styles.noPoster}>
            <Icon name="events" size={32} color={colors.cielo} />
          </View>
        )}
        <View style={styles.badge}>
          <AppText variant="price">{badge.day}</AppText>
          <AppText variant="date" color="ombra70" style={styles.month}>
            {badge.month}
          </AppText>
        </View>
      </View>
      <View style={styles.body}>
        <AppText variant="cardTitle" numberOfLines={3}>
          {title}
        </AppText>
        <AppText variant="small" color="cielo" numberOfLines={2}>
          {venue}
        </AppText>
        {when ? (
          <AppText variant="date" color="ombra70">
            {when}
          </AppText>
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', padding: 0, gap: 0, overflow: 'hidden' },
  poster: { width: 112, minHeight: 136, borderRightWidth: 1, borderRightColor: colors.ombra, overflow: 'hidden' },
  noPoster: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.calce, paddingTop: spacing.section },
  badge: {
    position: 'absolute',
    left: spacing.sm,
    top: spacing.sm,
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.postcard,
    borderWidth: 1,
    borderColor: colors.ombra,
    backgroundColor: colors.calcePuro,
  },
  month: { textTransform: 'uppercase' },
  body: { flex: 1, justifyContent: 'center', gap: spacing.xs, padding: spacing.md },
});
