// La pagina di un evento, come quella del sito: in breve, articolo, luogo con mappa, domande,
// fonti, dove dormire e altri eventi. Il corallo va a una sola cosa: i biglietti.
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Platform, Share, StyleSheet, View } from 'react-native';

import { listEvents } from '@/api';
import { placeMapHref } from '@/features/map';
import { useLanguage } from '@/i18n';
import type { PublicEvent, PublicEventDetail } from '@/site/api';
import { formatEventWhen } from '@/site/eventDate';
import { eventArticle, googleCalendarUrl, isEventEnded, relatedEvents, stayDatesFor } from '@/site/eventPage';
import { localizedText } from '@/site/localizedText';
import { mapsUrl } from '@/site/mapsUrl';
import { colors, radius, shadow, spacing } from '@/theme';
import { AppText, Button, Card, EmptyState, ErrorState, Header, Icon, LoadingState, MapView, PressableScale, Screen } from '@/ui';

import { BulletList, Fact, Paragraphs, Pill, Section, TextLink } from '../components/blocks';
import { EventCard } from '../components/EventCard';
import { knownGenres } from '../list/eventsModel';
import { safeWebUrl } from '../links';
import { useAsync } from '../useAsync';
import { useOpenLink } from '../useOpenLink';
import { useT } from '../useT';
import { accentOf, calendarFileUrl, directionsUrl, eventLocation, eventPageUrl, safeSources, truncate } from './detailModel';
import { loadEvent } from './loadEvent';

const TESTID = 'route:eventi/[id]';

export function EventDetailScreen({ id }: { id: string }) {
  const router = useRouter();
  const routes = useT('app.core.routes');
  const detail = useAsync(() => loadEvent(id), `event:${id}`);
  const result = detail.state.status === 'ready' ? detail.state.data : null;

  // Una copia porta all'originale (solo se l'originale non è a sua volta una copia).
  const redirectTo = result?.kind === 'redirect' ? result.id : null;
  useEffect(() => {
    if (redirectTo) router.replace(`/eventi/${encodeURIComponent(redirectTo)}`);
  }, [redirectTo, router]);

  if (result?.kind === 'event') return <EventPage event={result.event} />;

  return (
    <Screen testID={TESTID} scroll header={<Header title={routes('eventDetail')} />}>
      {detail.state.status === 'error' ? (
        <ErrorState error={detail.state.error} onRetry={detail.reload} />
      ) : result?.kind === 'missing' ? (
        <Missing />
      ) : (
        <LoadingState rows={2} />
      )}
    </Screen>
  );
}

function Missing() {
  const router = useRouter();
  const a = useT('app.events.detail');
  const page = useT('eventPage');
  return <EmptyState title={a('notFound')} actionLabel={page('allEvents')} onAction={() => router.dismissTo('/eventi')} />;
}

function EventPage({ event }: { event: PublicEventDetail }) {
  const router = useRouter();
  const { language } = useLanguage();
  const routes = useT('app.core.routes');
  const page = useT('eventPage');
  const events = useT('events');
  const a = useT('app.events.detail');
  const map = useT('app.map');
  const { open } = useOpenLink();
  const [now] = useState(() => Date.now());
  const others = useAsync(() => listEvents().catch((): PublicEvent[] => []), 'related-events');

  const ended = isEventEnded(event, now);
  const title = localizedText(event.title, language);
  const description = localizedText(event.description, language);
  const { article, own } = eventArticle(event, language);
  const when = formatEventWhen(event.startAt, event.endAt, language);
  const venue = event.venueName || page('genericVenue');
  const genres = knownGenres(event.genres).map((genre) => events(`genres.${genre}`));
  const accent = accentOf(event.accentColor);
  const lead = article?.summary || description;
  const pageUrl = eventPageUrl(event, language);
  const ticketUrl = safeWebUrl(event.ticketUrl);
  const credit = event.posterCredit && safeWebUrl(event.posterCredit.url) ? event.posterCredit : null;
  const sources = safeSources(event);
  const related = others.state.status === 'ready' ? relatedEvents(others.state.data, event, 4) : [];
  const stay = stayDatesFor(event, now);
  const dayLabel = (iso: string) =>
    new Intl.DateTimeFormat(language, { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`));

  const share = () =>
    void Share.share(Platform.OS === 'ios' ? { message: title, url: pageUrl } : { message: `${title}\n${pageUrl}` }).catch(() => undefined);

  return (
    <Screen testID={TESTID} scroll flush header={<Header title={routes('eventDetail')} />} contentStyle={styles.page}>
      <View style={[styles.hero, { backgroundColor: accent }]}>
        {event.posterUrl ? (
          <View style={styles.posterBox}>
            <Image source={{ uri: event.posterUrl }} style={styles.poster} resizeMode="cover" accessibilityLabel={a('posterLabel', { title })} />
            {credit ? (
              <View style={styles.credit}>
                <AppText variant="small" color="calcePuro">
                  {page('photoBy')}
                </AppText>
                <TextLink label={credit.label} color="calcePuro" onPress={() => open(credit.url)} />
              </View>
            ) : null}
          </View>
        ) : null}
        <AppText variant="display" color="calcePuro" accessibilityRole="header">
          {title}
        </AppText>
        <View style={styles.heroFacts}>
          <AppText variant="date" color="calcePuro">
            {when.date}
          </AppText>
          <AppText variant="bodyStrong" color="calcePuro">
            {venue}
          </AppText>
          {genres.length > 0 ? (
            <AppText variant="small" color="calcePuro">
              {genres.join(' · ')}
            </AppText>
          ) : null}
        </View>
      </View>

      <View style={styles.body}>
        <Card framed style={styles.glance}>
          <AppText variant="headline" accessibilityRole="header">
            {page('atAGlance')}
          </AppText>
          <View style={styles.facts}>
            <Fact first label={page('when')}>
              <AppText variant="date">{when.date}</AppText>
              <AppText variant="date" color="ombra70">
                {when.time}
              </AppText>
            </Fact>
            {event.openingHours ? (
              <Fact label={page('openingHours')}>
                <AppText selectable>{event.openingHours}</AppText>
              </Fact>
            ) : null}
            <Fact label={page('where')}>
              <AppText variant="bodyStrong" selectable>
                {venue}
              </AppText>
              {event.address ? (
                <AppText color="ombra70" selectable>
                  {event.address}
                </AppText>
              ) : null}
            </Fact>
            <Fact label={page('price')}>
              {event.priceInfo ? <AppText selectable>{event.priceInfo}</AppText> : <AppText color="ombra70">{page('priceUnknown')}</AppText>}
            </Fact>
          </View>
          {!ended ? (
            <View style={styles.actions}>
              {ticketUrl ? <Button label={page('tickets')} onPress={() => open(ticketUrl)} /> : null}
              {!ticketUrl && credit ? <Button variant="secondary" label={page('viewOnInstagram')} onPress={() => open(credit.url)} /> : null}
              <AppText variant="caption" color="ombra45">
                {page('addToCalendar')}
              </AppText>
              <Button
                variant="secondary"
                label={page('googleCalendar')}
                onPress={() =>
                  open(
                    googleCalendarUrl({
                      title,
                      startAt: event.startAt,
                      endAt: event.endAt,
                      details: `${truncate(lead, 300)}\n\n${pageUrl}`,
                      location: eventLocation(event),
                    })
                  )
                }
              />
              <Button variant="secondary" label={page('icsFile')} onPress={() => open(calendarFileUrl(event.id))} />
            </View>
          ) : null}
          <Button variant="secondary" label={page('share')} onPress={share} />
        </Card>

        {ended ? (
          <Card accessibilityRole="alert">
            <AppText variant="bodyStrong">{page('ended')}</AppText>
            <TextLink label={page('endedLink')} onPress={() => router.dismissTo('/eventi')} />
          </Card>
        ) : null}

        <Section title={page('aboutTitle')} style={styles.first}>
          {!own && language !== 'it' && article ? (
            <AppText variant="small" color="ombra70">
              {page('italianOnly')}
            </AppText>
          ) : null}
          <AppText variant="bodyStrong" selectable>
            {lead}
          </AppText>
          {article ? (
            <Paragraphs text={article.body.join('\n')} color="ombra70" />
          ) : (
            <View style={styles.fallback}>
              <AppText color="ombra70">
                {page('fallbackIntro', { name: title, date: when.multiDay ? when.date : `${when.date}, ${when.time}`, venue })}
              </AppText>
              <AppText color="ombra70">{page('fallbackOutro')}</AppText>
            </View>
          )}
        </Section>

        {article?.performers?.length ? (
          <Section title={page('performersTitle')}>
            <View style={styles.pills}>
              {article.performers.map((name, index) => (
                <Pill key={index} label={name} />
              ))}
            </View>
          </Section>
        ) : null}
        {article?.programme?.length ? (
          <Section title={page('programmeTitle')}>
            <BulletList items={article.programme} />
          </Section>
        ) : null}
        {article?.venue ? (
          <Section title={page('venueTitle')}>
            <Paragraphs text={article.venue} color="ombra70" />
          </Section>
        ) : null}
        {article?.gettingThere ? (
          <Section title={page('gettingThereTitle')}>
            <Paragraphs text={article.gettingThere} color="ombra70" />
          </Section>
        ) : null}
        {article?.highlights?.length ? (
          <Section title={page('highlightsTitle')}>
            <BulletList items={article.highlights} />
          </Section>
        ) : null}
        {article?.tips?.length ? (
          <Section title={page('tipsTitle')}>
            <BulletList items={article.tips} />
          </Section>
        ) : null}

        <Section title={page('locationTitle')}>
          <AppText selectable>
            <AppText variant="bodyStrong">{venue}</AppText>
            {event.address ? <AppText color="ombra70">{` · ${event.address}`}</AppText> : null}
          </AppText>
          {event.coordinates ? (
            <MapView mode="exact" center={event.coordinates} accessibilityLabel={page('map')} />
          ) : (
            <AppText color="ombra70">{page('noMap')}</AppText>
          )}
          {event.coordinates ? (
            <Button
              variant="secondary"
              label={map('howTo')}
              icon={<Icon name="directions" size={20} />}
              onPress={() => router.push(placeMapHref({ ...event.coordinates!, name: venue, address: event.address }))}
              testID="event-map"
            />
          ) : (
            // Senza il punto verificato la nostra mappa non basta: si cerca l'indirizzo in Google Maps.
            <View style={styles.actions}>
              <Button variant="secondary" label={page('directions')} onPress={() => open(directionsUrl(event))} />
              <Button variant="secondary" label={page('openInMaps')} onPress={() => open(mapsUrl(event))} />
            </View>
          )}
        </Section>

        {article?.faq?.length ? (
          <Section title={page('faqTitle')}>
            <View style={styles.faq}>
              {article.faq.map((item, index) => (
                <Faq key={index} question={item.q} answer={item.a} />
              ))}
            </View>
          </Section>
        ) : null}

        {sources.length > 0 ? (
          <Section title={page('sourcesTitle')}>
            <AppText variant="small" color="ombra70">
              {page('sourcesIntro')}
            </AppText>
            {sources.map((source) => (
              <View key={source.url}>
                <TextLink label={source.title} onPress={() => open(source.url)} />
                <AppText variant="small" color="ombra45">
                  {source.host}
                </AppText>
              </View>
            ))}
          </Section>
        ) : null}

        {!ended ? (
          <Section title={page('stayTitleGeneric')}>
            <Button
              variant="secondary"
              label={page('staySearch', { checkIn: dayLabel(stay.checkIn), checkOut: dayLabel(stay.checkOut) })}
              onPress={() => router.push(`/search?checkIn=${stay.checkIn}&checkOut=${stay.checkOut}`)}
            />
          </Section>
        ) : null}

        {related.length > 0 ? (
          <Section title={page('relatedTitle')}>
            <View style={styles.related}>
              {related.map((other) => (
                <EventCard key={other.id} event={other} />
              ))}
            </View>
            <Button variant="secondary" label={page('allEvents')} onPress={() => router.dismissTo('/eventi')} />
          </Section>
        ) : null}
      </View>
    </Screen>
  );
}

function Faq({ question, answer }: { question: string; answer: string }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <View style={styles.faqItem}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={question}
        accessibilityState={{ expanded }}
        onPress={() => setExpanded((value) => !value)}
        scaleTo={0.99}
        style={styles.faqQuestion}
      >
        <AppText variant="bodyStrong" style={styles.faqText}>
          {question}
        </AppText>
        <View style={{ transform: [{ rotate: expanded ? '90deg' : '-90deg' }] }}>
          <Icon name="back" size={20} />
        </View>
      </PressableScale>
      {expanded ? (
        <AppText color="ombra70" selectable>
          {answer}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: 0, paddingTop: 0 },
  // Il campo pieno col colore della locandina (già controllato per il contrasto con calce-puro).
  hero: { gap: spacing.lg, paddingHorizontal: spacing.gutter, paddingTop: spacing.xl, paddingBottom: spacing.section + spacing.xl },
  posterBox: { gap: spacing.sm, alignSelf: 'flex-start' },
  poster: {
    width: 168,
    aspectRatio: 3 / 4,
    borderRadius: radius.window,
    borderWidth: 1,
    borderColor: colors.ombra,
    backgroundColor: colors.calcePuro,
  },
  credit: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, flexWrap: 'wrap' },
  heroFacts: { gap: spacing.xs },
  body: { gap: spacing.xl, paddingHorizontal: spacing.gutter, paddingBottom: spacing.section },
  // «In breve» a cavallo del campo di colore.
  glance: { marginTop: -spacing.section - spacing.md, gap: spacing.lg, ...shadow.sun },
  facts: { gap: spacing.md },
  actions: { gap: spacing.md },
  first: { marginTop: 0 },
  fallback: { gap: spacing.md },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  faq: { borderTopWidth: 1, borderTopColor: colors.ombra12 },
  faqItem: { gap: spacing.sm, paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.ombra12 },
  faqQuestion: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  faqText: { flex: 1 },
  related: { gap: spacing.lg },
});
