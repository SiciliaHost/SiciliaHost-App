// Il contenuto a tutta pagina di ogni riquadro del Guest Hub. Ogni sezione ha al più un
// pulsante corallo: quello della cosa che si è venuti a fare.
import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';

import { placeMapHref } from '@/features/map';
import { useLanguage } from '@/i18n';
import type { GuestHubData } from '@/site/firebaseTypes';
import { localizedText } from '@/site/localizedText';
import { spacing } from '@/theme';
import { AppText, Button, Card, MapView } from '@/ui';

import { Fact, Paragraphs, Section } from '../components/blocks';
import { EventCard } from '../components/EventCard';
import { useOpenLink } from '../useOpenLink';
import { useT } from '../useT';
import { checkoutState, hubContacts, stayDateAtNoon } from './hubModel';

/** «venerdì 4 dicembre»: un giorno di Roma, scritto nella lingua dell'app. */
export function formatStayDay(iso: string, language: string, month: 'long' | 'short' = 'long'): string {
  return new Intl.DateTimeFormat(language, {
    ...(month === 'long' ? { weekday: 'long' as const } : {}),
    day: 'numeric',
    month,
    timeZone: 'Europe/Rome',
  }).format(stayDateAtNoon(iso));
}

/** Il conto alla rovescia del check-out, con i testi del sito; null a soggiorno finito. */
export function useCountdown(checkOut: string, now: Date): string | null {
  const t = useT('guestHub');
  const state = checkoutState(checkOut, now);
  if (state.kind === 'past') return null;
  if (state.kind === 'today') return t('checkoutCountdownToday');
  if (state.kind === 'tomorrow') return t('checkoutCountdownTomorrow');
  return t('checkoutCountdownDays', { days: state.days });
}

type Copied = 'password' | 'network' | 'failed' | null;

export function WifiSection({ wifi }: { wifi: NonNullable<GuestHubData['property']['wifiInfo']> }) {
  const site = useT('guestHub');
  const t = useT('app.events.hub');
  const [copied, setCopied] = useState<Copied>(null);

  const copy = async (text: string, what: 'password' | 'network') => {
    const done = await Clipboard.setStringAsync(text).catch(() => false);
    setCopied(done ? what : 'failed');
    AccessibilityInfo.announceForAccessibility(done ? t('copied') : t('copyFailed'));
  };

  return (
    <>
      <Card framed>
        <Fact first label={t('networkLabel')}>
          <AppText variant="title" selectable>
            {wifi.ssid}
          </AppText>
        </Fact>
        <Fact label={site('wifiPasswordLabel')}>
          <AppText variant="title" selectable>
            {wifi.password || t('noPassword')}
          </AppText>
        </Fact>
      </Card>
      <View style={styles.actions}>
        {wifi.password ? (
          <Button
            label={copied === 'password' ? t('copied') : t('copyPassword')}
            onPress={() => void copy(wifi.password, 'password')}
          />
        ) : null}
        <Button
          variant="secondary"
          label={copied === 'network' ? t('copied') : t('copyNetwork')}
          onPress={() => void copy(wifi.ssid, 'network')}
        />
      </View>
      {copied === 'failed' ? (
        <AppText variant="small" color="coralloFondo" accessibilityRole="alert">
          {t('copyFailed')}
        </AppText>
      ) : null}
    </>
  );
}

export function ArrivalSection({ data, now }: { data: GuestHubData; now: Date }) {
  const t = useT('guestHub');
  const { language } = useLanguage();
  const countdown = useCountdown(data.booking.checkOut, now);
  const checklist = data.property.departureChecklist;
  return (
    <>
      <Card framed>
        <Fact first label={t('checkInLabel')}>
          <AppText variant="price">{formatStayDay(data.booking.checkIn, language)}</AppText>
        </Fact>
        <Fact label={t('checkOutLabel')}>
          <AppText variant="price">{formatStayDay(data.booking.checkOut, language)}</AppText>
        </Fact>
      </Card>
      {countdown ? <AppText variant="bodyStrong">{countdown}</AppText> : null}
      {checklist?.it ? (
        <Section title={t('departureChecklistTitle')}>
          <Paragraphs text={localizedText(checklist, language)} />
        </Section>
      ) : null}
    </>
  );
}

export function AddressSection({ data }: { data: GuestHubData }) {
  const t = useT('guestHub');
  const map = useT('app.map');
  const { language } = useLanguage();
  const router = useRouter();
  const { openInMaps } = useOpenLink();
  const { address, coordinates } = data.property;
  return (
    <>
      {address ? (
        <AppText variant="headline" selectable>
          {address}
        </AppText>
      ) : null}
      {coordinates ? <MapView mode="exact" center={coordinates} accessibilityLabel={t('mapLabel')} style={styles.map} /> : null}
      {coordinates ? (
        <Button
          label={map('howTo')}
          onPress={() => router.push(placeMapHref({ ...coordinates, name: localizedText(data.property.title, language), address }))}
          testID="hub-map"
        />
      ) : (
        <Button label={t('openInMaps')} onPress={() => openInMaps({ address })} />
      )}
    </>
  );
}

export function ContactsSection({ data }: { data: GuestHubData }) {
  const site = useT('guestHub');
  const t = useT('app.events.hub');
  const { open } = useOpenLink();
  const contacts = hubContacts(data);
  return (
    <>
      {contacts.map((contact, index) => {
        // Il corallo va solo al primo modo di raggiungere il primo contatto.
        const callIsPrimary = index === 0 && !contact.whatsappUrl;
        return (
          <Card key={contact.kind} framed style={styles.contact}>
            <View>
              <AppText variant="headline" selectable>
                {contact.name || site('contactTitle')}
              </AppText>
              <AppText variant="small" color="ombra70">
                {contact.kind === 'host' ? t('hostRole') : t('managerRole')}
              </AppText>
            </View>
            {contact.whatsappUrl ? (
              <Button
                variant={index === 0 ? 'primary' : 'secondary'}
                label={t('whatsapp')}
                onPress={() => open(contact.whatsappUrl!)}
              />
            ) : null}
            {contact.callUrl ? (
              <Button
                variant={callIsPrimary ? 'primary' : 'secondary'}
                label={contact.phone ? t('callNumber', { number: contact.phone }) : site('hostCall')}
                onPress={() => open(contact.callUrl!)}
              />
            ) : null}
          </Card>
        );
      })}
    </>
  );
}

export function EventsDuringStaySection({ data }: { data: GuestHubData }) {
  return (
    <>
      {data.eventsDuringStay.map((event) => (
        <EventCard key={event.id} event={event} />
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  actions: { gap: spacing.md },
  map: { aspectRatio: 1 },
  contact: { gap: spacing.md },
});
