// «In primo piano»: la fila di schede che scorre di lato (come lo slider del sito). Ogni scheda ha
// la locandina con l'etichetta del giorno (Oggi, Domani o il giorno della settimana) e l'ora, o
// «fino al …» per ciò che è aperto più giorni. Nessun caricamento qui: gli eventi arrivano da
// fuori (`useFeaturedEvents`, o l'elenco già in mano).
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, ScrollView, StyleSheet, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';

import { useLanguage } from '@/i18n';
import type { PublicEvent } from '@/site/api';
import { romeCalendarDay } from '@/site/eventDate';
import { localizedText } from '@/site/localizedText';
import { colors, radius, spacing } from '@/theme';
import { AppText, Card, Icon } from '@/ui';

import { addDays, isSingleSession, listingDays } from '../list/featured';
import { elidesUntil } from '../list/eventsModel';
import { useT } from '../useT';

const MAX_CARD_WIDTH = 300;
const CARD_SHARE = 0.8;
const TIME_ZONE = 'Europe/Rome';

export interface FeaturedEventsRailProps {
  events: PublicEvent[];
  /** Al tocco di una scheda. Senza, si apre la pagina dell'evento. */
  onOpen?: (event: PublicEvent) => void;
  /** «Adesso» per decidere Oggi/Domani; senza, l'ora corrente. */
  nowMs?: number;
  /** Il margine della schermata che contiene la fila: la fila scorre fino al bordo dello schermo. */
  edge?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function FeaturedEventsRail({ events, onOpen, nowMs, edge = spacing.gutter, style, testID = 'featured-events' }: FeaturedEventsRailProps) {
  const router = useRouter();
  const { language } = useLanguage();
  const { width } = useWindowDimensions();
  const a = useT('app.events.featured');
  const t = useT('events');
  const cardTexts = useT('eventCard');

  const [mountedAt] = useState(Date.now);
  const now = nowMs ?? mountedAt;
  const today = romeCalendarDay(now);
  const tomorrow = addDays(today, 1);
  const cardWidth = Math.min(MAX_CARD_WIDTH, Math.round(width * CARD_SHARE));

  if (events.length === 0) return null;

  const weekday = new Intl.DateTimeFormat(language, { weekday: 'short', day: 'numeric', timeZone: TIME_ZONE });
  const time = new Intl.DateTimeFormat(language, { hour: '2-digit', minute: '2-digit', timeZone: TIME_ZONE });
  const untilDate = new Intl.DateTimeFormat(language, { day: 'numeric', month: 'short', timeZone: TIME_ZONE });

  const open = (event: PublicEvent) => (onOpen ? onOpen(event) : router.push(`/eventi/${encodeURIComponent(event.id)}`));

  return (
    <ScrollView
      testID={testID}
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityLabel={a('rail')}
      decelerationRate="fast"
      snapToInterval={cardWidth + spacing.md}
      snapToAlignment="start"
      style={[{ marginHorizontal: -edge, flexGrow: 0 }, style]}
      contentContainerStyle={{ gap: spacing.md, paddingHorizontal: edge, paddingBottom: spacing.sm }}
    >
      {events.map((event) => {
        const day = listingDays(event, today)[0];
        const single = isSingleSession(event);
        const startsThatDay = romeCalendarDay(event.startAt) === day;
        const dayLabel = day === today ? a('today') : day === tomorrow ? a('tomorrow') : weekday.format(new Date(Math.max(event.startAt, now)));
        const detail = single
          ? startsThatDay
            ? time.format(new Date(event.startAt))
            : null
          : t('until', { date: untilDate.format(new Date(event.endAt)), elide: elidesUntil(event.endAt) ? 'yes' : 'no' });
        const title = localizedText(event.title, language);
        const venue = event.venueName || cardTexts('genericVenue');
        return (
          <Card
            key={event.id}
            framed
            onPress={() => open(event)}
            accessibilityLabel={[dayLabel, detail, title, venue].filter(Boolean).join(', ')}
            style={[styles.card, { width: cardWidth }]}
          >
            <View style={styles.poster}>
              {event.posterUrl ? (
                <Image source={{ uri: event.posterUrl }} style={StyleSheet.absoluteFill} resizeMode="cover" />
              ) : (
                <View style={styles.noPoster}>
                  <Icon name="events" size={32} color={colors.cielo} />
                </View>
              )}
              <View style={styles.tag}>
                <AppText variant="caption" style={styles.dayText}>
                  {dayLabel}
                </AppText>
                {detail ? <AppText variant={single ? 'price' : 'caption'}>{detail}</AppText> : null}
              </View>
            </View>
            <View style={styles.body}>
              <AppText variant="cardTitle" numberOfLines={3}>
                {title}
              </AppText>
              <AppText variant="small" color="cielo" numberOfLines={2}>
                {venue}
              </AppText>
            </View>
          </Card>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  card: { padding: 0, gap: 0, overflow: 'hidden' },
  poster: { aspectRatio: 16 / 11, borderBottomWidth: 1, borderBottomColor: colors.ombra, overflow: 'hidden' },
  noPoster: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.calce },
  tag: {
    position: 'absolute',
    left: spacing.sm,
    top: spacing.sm,
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.postcard,
    borderWidth: 1,
    borderColor: colors.ombra,
    backgroundColor: colors.calcePuro,
  },
  dayText: { textTransform: 'uppercase' },
  body: { gap: spacing.xs, padding: spacing.md },
});
