// Il Guest Hub: un solo insieme di componenti per hub/[bookingId] e guest/[code]. Si apre in
// viaggio, spesso con le valigie in mano: ogni informazione sta a un tocco dal menu.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { GuestHubNotFoundError } from '@/api';
import { useLanguage } from '@/i18n';
import type { GuestHubData } from '@/site/firebaseTypes';
import { localizedText } from '@/site/localizedText';
import { colors, radius, shadow, spacing } from '@/theme';
import { AppText, EmptyState, ErrorState, Header, Hub, LoadingState, previewLines, Screen, type HubSection } from '@/ui';

import { Paragraphs, Section } from '../components/blocks';
import type { AsyncState } from '../useAsync';
import { useT } from '../useT';
import {
  AddressSection,
  ArrivalSection,
  ContactsSection,
  EventsDuringStaySection,
  formatStayDay,
  useCountdown,
  WifiSection,
} from './HubSections';
import { checkoutState, excerpt, hubContacts, visibleSections, type HubSectionKey } from './hubModel';

export interface GuestHubViewProps {
  testID: string;
  state: AsyncState<GuestHubData>;
  onRetry: () => void;
}

export function GuestHubView({ testID, state, onRetry }: GuestHubViewProps) {
  const site = useT('guestHub');
  const t = useT('app.events.hub');

  if (state.status === 'ready') return <ReadyHub testID={testID} data={state.data} />;

  return (
    <Screen testID={testID} scroll header={<Header title={t('title')} />}>
      {state.status === 'loading' ? (
        <>
          <AppText color="ombra70">{site('loadingTitle')}</AppText>
          <LoadingState rows={2} />
        </>
      ) : state.error instanceof GuestHubNotFoundError ? (
        <EmptyState title={site('notFoundTitle')} body={site('notFoundBody')} />
      ) : (
        <ErrorState error={state.error} onRetry={onRetry} />
      )}
    </Screen>
  );
}

function ReadyHub({ testID, data }: { testID: string; data: GuestHubData }) {
  const t = useT('app.events.hub');
  const { language } = useLanguage();
  const [now] = useState(() => new Date());
  const countdown = useCountdown(data.booking.checkOut, now);

  const { property, booking, eventsDuringStay } = data;
  const text = (value: Parameters<typeof localizedText>[0]) => localizedText(value, language);
  const contacts = hubContacts(data);
  const soon = ['today', 'tomorrow'].includes(checkoutState(booking.checkOut, now).kind);
  // Il server dà indirizzo, Wi-Fi e recapiti solo per una prenotazione confermata.
  const pending = !property.address && !property.coordinates && !property.wifiInfo && contacts.length === 0;

  const build: Record<HubSectionKey, () => Omit<HubSection<HubSectionKey>, 'key' | 'title'>> = {
    wifi: () => ({
      icon: 'wifi',
      preview: { lines: previewLines([property.wifiInfo?.ssid, property.wifiInfo?.password ? t('wifiHint') : t('noPassword')]) },
      content: () => <WifiSection wifi={property.wifiInfo!} />,
    }),
    arrival: () => ({
      icon: 'key',
      preview: {
        lines: previewLines([
          t('checkInShort', { date: formatStayDay(booking.checkIn, language, 'short') }),
          t('checkOutShort', { date: formatStayDay(booking.checkOut, language, 'short') }),
        ]),
        alert: soon ? countdown : null,
      },
      content: () => <ArrivalSection data={data} now={now} />,
    }),
    address: () => ({
      icon: 'pin',
      preview: { lines: previewLines([property.address, property.zone]) },
      content: () => <AddressSection data={data} />,
    }),
    rules: () => ({
      icon: 'rules',
      preview: { lines: previewLines([property.houseRules && excerpt(text(property.houseRules))]) },
      content: () => <Paragraphs text={text(property.houseRules!)} />,
    }),
    tips: () => ({
      icon: 'tips',
      preview: { lines: previewLines([property.localTips && excerpt(text(property.localTips))]) },
      content: () => <Paragraphs text={text(property.localTips!)} />,
    }),
    contacts: () => ({
      icon: 'phone',
      preview: { lines: previewLines([contacts[0]?.name, t('contactsCount', { count: contacts.length })]) },
      content: () => <ContactsSection data={data} />,
    }),
    events: () => ({
      icon: 'events',
      preview: {
        lines: previewLines([
          t('eventsCount', { count: eventsDuringStay.length }),
          eventsDuringStay[0] && text(eventsDuringStay[0].title),
        ]),
      },
      content: () => <EventsDuringStaySection data={data} />,
    }),
  };

  const titles: Record<HubSectionKey, string> = {
    wifi: t('tiles.wifi'),
    arrival: t('tiles.arrival'),
    address: t('tiles.address'),
    rules: t('tiles.rules'),
    tips: t('tiles.tips'),
    contacts: t('tiles.contacts'),
    events: t('tiles.events'),
  };
  const sections = visibleSections(data).map((key) => ({ key, title: titles[key], ...build[key]() }));

  return (
    <Hub<HubSectionKey>
      testID={testID}
      title={t('title')}
      sections={sections}
      header={
        <View style={styles.hero}>
          <View>
            <AppText variant="display" color="calcePuro" accessibilityRole="header">
              {text(property.title)}
            </AppText>
            <AppText color="calcePuro">{property.zone}</AppText>
          </View>
          <View style={styles.stay}>
            <AppText variant="date" color="calcePuro">
              {`${formatStayDay(booking.checkIn, language, 'short')} – ${formatStayDay(booking.checkOut, language, 'short')}`}
            </AppText>
            {countdown ? (
              <AppText variant="bodyStrong" color="calcePuro">
                {countdown}
              </AppText>
            ) : null}
          </View>
        </View>
      }
      footer={
        <>
          {pending ? <AppText color="ombra70">{t('pendingNote')}</AppText> : null}
          {property.description.it ? (
            <Section title={t('aboutHouse')}>
              <Paragraphs text={text(property.description)} color="ombra70" />
            </Section>
          ) : null}
        </>
      }
    />
  );
}

const styles = StyleSheet.create({
  // Il campo pieno Cielo delle testate del registro incorniciato.
  hero: {
    gap: spacing.lg,
    padding: spacing.xl,
    borderRadius: radius.window,
    borderWidth: 1,
    borderColor: colors.ombra,
    backgroundColor: colors.cielo,
    ...shadow.sun,
  },
  stay: { gap: spacing.xs },
});
