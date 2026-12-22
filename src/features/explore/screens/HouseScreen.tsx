// La scheda di una casa, con la struttura della scheda dell'app host: in testa foto, nome, zona,
// anteprima del prezzo e «Prenota»; sotto il menu a riquadri, che apre ogni sezione a tutta
// pagina nella stessa rotta (Indietro torna al menu).
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Share, StyleSheet, View } from 'react-native';

import type { BlockedNights, PropertyDetail } from '@/api';
import { useLanguage } from '@/i18n';
import { FREE_CANCELLATION_DAYS } from '@/site/bookingPolicy';
import { cardNightlyPrice } from '@/site/cardPrice';
import { localizedText } from '@/site/localizedText';
import { previewServices } from '@/site/services';
import { todayInRome } from '@/site/stay';
import { zoneSlugOf } from '@/site/zones';
import { colors, radius, spacing, touch } from '@/theme';
import { AppText, EmptyState, ErrorState, Header, Hub, LoadingState, previewLines, Screen, type HubSection } from '@/ui';

import { reconcileDates } from '../calendar';
import { AvailabilityPanel } from '../components/AvailabilityPanel';
import { BookingSummary } from '../components/BookingSummary';
import { Drawing } from '../components/Drawing';
import { Gallery } from '../components/Gallery';
import {
  HostSection,
  LocationPanel,
  NearbyPanel,
  OverviewPanel,
  QuickFactsRow,
  RulesPanel,
  ServicesPanel,
  SleepingPanel,
  useServiceName,
} from '../components/panels';
import { ShuttleBanner } from '../components/ShuttleBanner';
import { useAvailability, useHouse } from '../data';
import { dateSpan } from '../dates';
import { capGuests, houseSections, languageNames, quickFacts, sleepingPlan, type HouseSection } from '../house';
import { useT } from '../i18n';
import { bookingHref, messageHostHref, siteHouseUrl, zonaHref } from '../links';
import { firstParam, parseSearchQuery, type Stay } from '../params';
import type { Loaded } from '../useLoad';

const ROUTE = 'route:casa/[id]';

export function HouseScreen() {
  const params = useLocalSearchParams();
  const id = firstParam(params.id) ?? '';
  const today = todayInRome();
  const house = useHouse(id);
  const availability = useAvailability(id);
  const route = useT('app.core.routes');
  const home = useT('home');
  const a = useT('app.explore.house');
  const router = useRouter();

  if (house.status !== 'ready' || !house.data) {
    return (
      <Screen testID={ROUTE} header={<Header title={route('house')} />} scroll>
        {house.status === 'loading' ? <LoadingState rows={2} /> : null}
        {house.status === 'error' ? <ErrorState error={house.error} onRetry={house.retry} /> : null}
        {house.status === 'ready' ? (
          <EmptyState title={a('notFoundTitle')} body={a('notFoundBody')} actionLabel={home('noResultsAction')} onAction={() => router.replace('/soggiorni')} />
        ) : null}
      </Screen>
    );
  }

  // `key`: una casa diversa riparte da capo (date, ospiti, sezione aperta).
  return (
    <House
      key={house.data.id}
      property={house.data}
      availability={availability}
      today={today}
      initial={parseSearchQuery(params, today)}
    />
  );
}

interface HouseProps {
  property: PropertyDetail;
  availability: Loaded<BlockedNights[]>;
  today: string;
  /** Ciò che arriva dalla ricerca o da un link. */
  initial: Stay;
}

function House({ property, availability, today, initial }: HouseProps) {
  const router = useRouter();
  const { language } = useLanguage();
  const page = useT('propertyPage');
  const nearbyText = useT('propertyPage.nearby');
  const hostText = useT('propertyPage.host');
  const factsText = useT('propertyPage.facts');
  const rulesText = useT('propertyPage.rules');
  const sleepingText = useT('propertyPage.sleeping');
  const card = useT('propertyCard');
  const search = useT('searchBar');
  const amenities = useT('amenities');
  const a = useT('app.explore.house');
  const serviceName = useServiceName();

  const [chosen, setChosen] = useState<Stay>(() => ({
    checkIn: initial.checkIn,
    checkOut: initial.checkOut,
    guests: capGuests(initial.guests, property.maxGuests),
  }));
  const [open, setOpen] = useState<HouseSection | null>(null);

  // Le date cercate valgono finché la disponibilità non dice che non sono libere.
  const stay = availability.status === 'ready' ? reconcileDates(chosen, availability.data) : chosen;
  const datesDropped = !!chosen.checkIn && !stay.checkIn;

  const title = localizedText(property.title, language);
  const zoneSlug = zoneSlugOf(property.zone);
  const book = () => router.push(bookingHref(property.id, stay));
  const message = () => router.push(messageHostHref(property.id));
  const share = () => {
    const url = siteHouseUrl(property.id, language);
    // Chiuso dall'utente o non disponibile: non c'è nulla da dire.
    Share.share({ message: `${title}\n${url}` }).catch(() => undefined);
  };

  const join = (parts: (string | null | undefined)[]) => parts.filter(Boolean).join(' · ');
  const facts = quickFacts(property);
  const plan = sleepingPlan(property);
  const serviceNames = property.services?.length
    ? previewServices(property.services, 3).map(serviceName)
    : property.amenities.slice(0, 3).map((key) => amenities(key));
  const from = cardNightlyPrice(property, stay.guests, stay.checkIn || today).price;

  const sections: Record<HouseSection, Omit<HubSection<HouseSection>, 'key'>> = {
    overview: {
      title: page('tabs.overview'),
      icon: 'info',
      preview: { lines: previewLines([localizedText(property.description, language)]) },
      content: () => <OverviewPanel property={property} />,
    },
    sleeping: {
      title: page('tabs.sleeping'),
      icon: 'bed',
      preview: {
        lines: previewLines([
          join(facts.filter((f) => f.icon === 'bedrooms' || f.icon === 'beds').map((f) => factsText(f.message.key, f.message.values))),
          plan.rooms[0] ? sleepingText(plan.rooms[0].name.key, plan.rooms[0].name.values) : null,
        ]),
      },
      content: () => <SleepingPanel property={property} />,
    },
    services: {
      title: a('services'),
      icon: <Drawing name="wifi" />,
      preview: {
        lines: previewLines([
          serviceNames.join(' · '),
          a('servicesCount', { count: property.services?.length || property.amenities.length }),
        ]),
      },
      content: () => <ServicesPanel property={property} />,
    },
    availability: {
      title: page('tabs.availability'),
      icon: 'calendar',
      preview: {
        lines: previewLines([
          stay.checkIn ? dateSpan(stay.checkIn, stay.checkOut, language) : search('summaryAnyDates'),
          card('priceFromPerNight', { price: from }),
        ]),
        alert: availability.status === 'error' ? a('availabilityMissing') : null,
      },
      content: () => (
        <AvailabilityPanel
          property={property}
          availability={availability}
          stay={stay}
          today={today}
          datesDropped={datesDropped}
          onDates={(checkIn, checkOut) =>
            setChosen({ ...stay, checkIn: checkIn || undefined, checkOut: checkOut || undefined })
          }
          onGuests={(guests) => setChosen({ ...stay, guests: guests || undefined })}
          onBook={book}
        />
      ),
    },
    rules: {
      title: page('tabs.rules'),
      icon: 'rules',
      preview: {
        lines: previewLines([
          join([
            property.checkInTime ? rulesText('checkInFrom', { time: property.checkInTime }) : null,
            property.checkOutTime ? rulesText('checkOutBy', { time: property.checkOutTime }) : null,
          ]),
          a('cancellationShort', { days: FREE_CANCELLATION_DAYS }),
        ]),
      },
      content: () => <RulesPanel property={property} />,
    },
    nearby: {
      title: nearbyText('title'),
      icon: 'experiences',
      preview: {
        lines: previewLines(
          property.nearby?.length
            ? property.nearby.map((place) => join([nearbyText(`type.${place.type}`), nearbyText(place.mode, { minutes: place.minutes })]))
            : [property.transportNote ? localizedText(property.transportNote, language) : null]
        ),
      },
      content: () => <NearbyPanel property={property} />,
    },
    host: {
      title: page('tabs.host'),
      icon: 'messages',
      preview: {
        lines: previewLines([
          property.host?.name ? hostText('hostedBy', { name: property.host.name }) : page('contact.title'),
          property.host?.languages?.length ? hostText('languages', { languages: languageNames(property.host.languages, language) }) : null,
        ]),
      },
      content: () => <HostSection property={property} onMessage={message} />,
    },
    location: {
      title: page('tabs.location'),
      icon: 'pin',
      preview: { lines: previewLines([property.zone, a('areaPreview')]) },
      content: () => <LocationPanel property={property} />,
    },
  };

  return (
    <Hub<HouseSection>
      testID={ROUTE}
      open={open}
      onOpenChange={setOpen}
      sections={houseSections(property).map((key) => ({ key, ...sections[key] }))}
      actions={
        <Pressable accessibilityRole="button" accessibilityLabel={page('gallery.share')} onPress={share} style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
          <Drawing name="share" color={colors.ombra} />
        </Pressable>
      }
      header={
        <View style={styles.head}>
          <Gallery photos={property.photos} title={title} />
          <View>
            <AppText variant="title" accessibilityRole="header">
              {title}
            </AppText>
            {zoneSlug ? (
              <Pressable accessibilityRole="link" accessibilityLabel={property.zone} onPress={() => router.push(zonaHref(zoneSlug))} style={styles.zone}>
                <AppText variant="bodyStrong" color="cielo" style={styles.zoneText}>
                  {property.zone}
                </AppText>
              </Pressable>
            ) : null}
          </View>
          <QuickFactsRow property={property} />
          <BookingSummary
            property={property}
            stay={stay}
            today={today}
            onBook={book}
            onMessage={message}
            onPickDates={() => setOpen('availability')}
          />
          {datesDropped ? (
            <AppText variant="small" color="coralloFondo" accessibilityLiveRegion="polite">
              {a('datesDropped')}
            </AppText>
          ) : null}
        </View>
      }
      footer={<ShuttleBanner />}
    />
  );
}

const styles = StyleSheet.create({
  head: { gap: spacing.lg },
  action: { width: touch.min, height: touch.min, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  pressed: { backgroundColor: colors.ombra12 },
  zone: { minHeight: touch.min, justifyContent: 'center', alignSelf: 'flex-start' },
  zoneText: { textDecorationLine: 'underline' },
});
