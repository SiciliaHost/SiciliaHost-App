// «Numeri utili»: emergenze a un tocco (con conferma), salute (guardia medica e guardia medica
// turistica con lo stato di adesso, pronto soccorso), servizi (farmacie di turno, Polizia Municipale,
// oggetti smarriti) e traffico (ZTL attiva adesso, strisce blu, parcheggio). Funzioni pure in status.ts.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';
import { AppText, Button, Card } from '@/ui';

import { GuideSection, GuideWorld } from '../../components/GuideWorld';
import { SourceNote } from '../../components/SourceNote';
import { StatusLine } from '../../components/StatusLine';
import { useGuideText } from '../../localized';
import { useGuideActions } from '../../useGuideActions';
import { useGuideT } from '../../useT';
import {
  ASP_CONTACTS,
  BLUE_SOURCE,
  BLUE_ZONES,
  DOCUMENTS_NOTE,
  GUARDIA_MEDICA_FEES,
  GUARDIA_MEDICA_SOURCE,
  GUARDIA_TURISTICA_SOURCE,
  HOSPITALS,
  LINKS,
  LOST_AIRPORT,
  PARKING_UNGHERIA,
  PHARMACY_SOURCE,
  POLICE,
  ZTL_CALLCENTER,
  ZTL_DESK,
  ZTL_HOURS_TEXT,
  ZTL_RULE,
  ZTL_SOURCE_INFO,
} from './data';
import { ContactCard } from './ContactCard';
import { EmergencySection } from './EmergencySection';
import { NowLine } from './NowLine';
import { guardiaMedicaStatus, isTouristGuardSeason, ztlStatus } from './status';

export function NumeriScreen({ now: fixedNow }: { now?: Date } = {}) {
  const a = useGuideT('worlds.numeri');
  const t = useGuideT('common');
  const l = useGuideText();
  const { call, openMap, openLink } = useGuideActions();
  const [mountedAt] = useState(() => new Date());
  const now = fixedNow ?? mountedAt;

  const guardia = guardiaMedicaStatus(now);
  const ztl = ztlStatus(now);
  const ztlText =
    ztl.state === 'open'
      ? a('ztl.active', { time: ztl.until ?? '' })
      : !ztl.next
        ? a('ztl.inactive')
        : ztl.next.daysAhead === 0
          ? a('ztl.inactiveToday', { time: ztl.next.time })
          : ztl.next.daysAhead === 1
            ? a('ztl.inactiveTomorrow', { time: ztl.next.time })
            : a('ztl.inactiveOn', { day: t(`weekday.${ztl.next.weekday}`), time: ztl.next.time });

  return (
    <GuideWorld world="numeri" testID="route:guida/numeri">
      <GuideSection title={a('emergency.title')} description={a('emergency.note')} testID="numbers-emergency">
        <EmergencySection />
      </GuideSection>

      <GuideSection title={a('health.title')} description={a('health.note')} testID="numbers-health">
        <Card testID="guardia-medica" style={styles.card}>
          <AppText variant="cardTitle" accessibilityRole="header">
            {a('guardia.title')}
          </AppText>
          <NowLine testID="guardia-status" active={guardia.state === 'active'} text={guardia.state === 'active' ? a('guardia.active') : a('guardia.inactive', { time: guardia.from })} />
          <AppText variant="small" color="ombra70">
            {a('guardia.hours')}
          </AppText>
          <AppText variant="small" color="ombra70">
            {l(GUARDIA_MEDICA_FEES)}
          </AppText>
          <AppText variant="small" color="ombra45">
            {a('guardia.holidays')}
          </AppText>
          <Button variant="secondary" label={a('guardia.sites')} onPress={() => openLink(LINKS.guardiaSites)} />
          <SourceNote source={GUARDIA_MEDICA_SOURCE.source} verifiedAt={GUARDIA_MEDICA_SOURCE.verifiedAt} />
        </Card>

        <Card testID="guardia-turistica" style={styles.card}>
          <AppText variant="cardTitle" accessibilityRole="header">
            {a('tourist.title')}
          </AppText>
          <NowLine testID="tourist-status" active={isTouristGuardSeason(now)} text={isTouristGuardSeason(now) ? a('tourist.inSeason') : a('tourist.offSeason')} />
          <AppText variant="small" color="ombra70">
            {a('tourist.season')}
          </AppText>
          <Button variant="secondary" label={a('tourist.sites')} onPress={() => openLink(LINKS.guardiaTuristica)} />
          <SourceNote source={GUARDIA_TURISTICA_SOURCE.source} verifiedAt={GUARDIA_TURISTICA_SOURCE.verifiedAt} />
        </Card>

        <AppText variant="bodyStrong" accessibilityRole="header">
          {a('hospitals.title')}
        </AppText>
        {HOSPITALS.map((hospital) => (
          <ContactCard key={hospital.id} contact={hospital} />
        ))}
        {ASP_CONTACTS.map((contact) => (
          <ContactCard key={contact.id} contact={contact} />
        ))}
      </GuideSection>

      <GuideSection title={a('services.title')} testID="numbers-services">
        <Card testID="pharmacy" style={styles.card}>
          <AppText variant="cardTitle" accessibilityRole="header">
            {a('pharmacy.title')}
          </AppText>
          <AppText variant="small" color="ombra70">
            {a('pharmacy.note')}
          </AppText>
          <View style={styles.actions}>
            <Button variant="secondary" label={a('pharmacy.day')} onPress={() => openLink(LINKS.pharmacyDay)} />
            <Button variant="secondary" label={a('pharmacy.night')} onPress={() => openLink(LINKS.pharmacyNight)} />
          </View>
          <SourceNote source={PHARMACY_SOURCE.source} verifiedAt={PHARMACY_SOURCE.verifiedAt} />
        </Card>
        <ContactCard contact={POLICE}>
          <AppText variant="small" color="ombra70">
            {l(DOCUMENTS_NOTE)}
          </AppText>
        </ContactCard>
        <ContactCard contact={LOST_AIRPORT}>
          <StatusLine hours={LOST_AIRPORT.hours} now={now} testID="lost-status" />
        </ContactCard>
      </GuideSection>

      <GuideSection title={a('traffic.title')} testID="numbers-traffic">
        <Card testID="ztl" style={styles.card}>
          <AppText variant="cardTitle" accessibilityRole="header">
            {a('ztl.title')}
          </AppText>
          <NowLine testID="ztl-status" active={ztl.state === 'open'} text={ztlText} />
          <AppText variant="small" color="ombra45">
            {a('ztl.caveat')}
          </AppText>
          <AppText variant="small" color="ombra70">
            {l(ZTL_RULE)}
          </AppText>
          <AppText variant="small" color="ombra70">
            {l(ZTL_HOURS_TEXT)}
          </AppText>
          <AppText variant="small" color="ombra70">
            {l(ZTL_DESK)}
          </AppText>
          <View style={styles.actions}>
            <Button variant="secondary" label={`${t('call')} ${l(ZTL_CALLCENTER.label)}`} onPress={() => call(ZTL_CALLCENTER.number, l(ZTL_CALLCENTER.label))} />
            <Button variant="link" label={a('ztl.portal')} onPress={() => openLink(LINKS.ztlPortal)} />
          </View>
          <AppText variant="caption" color="ombra45">
            {l(ZTL_CALLCENTER.note)}
          </AppText>
          <SourceNote source={ZTL_SOURCE_INFO.source} verifiedAt={ZTL_SOURCE_INFO.verifiedAt} />
        </Card>
        <Card testID="blue-zones" style={styles.card}>
          <AppText variant="cardTitle" accessibilityRole="header">
            {a('blue.title')}
          </AppText>
          <AppText variant="small" color="ombra70">
            {l(BLUE_ZONES)}
          </AppText>
          <Button variant="link" label={t('website')} onPress={() => openLink(BLUE_SOURCE)} />
          <SourceNote source={BLUE_SOURCE} verifiedAt="2026-12-01" />
        </Card>
        <Card testID="parking-ungheria" style={styles.card}>
          <AppText variant="cardTitle" accessibilityRole="header">
            {l(PARKING_UNGHERIA.name)}
          </AppText>
          <AppText variant="small" color="ombra70">
            {PARKING_UNGHERIA.address}
          </AppText>
          <AppText variant="small" color="ombra70">
            {l(PARKING_UNGHERIA.text)}
          </AppText>
          <Button variant="secondary" label={t('map')} onPress={() => openMap({ name: l(PARKING_UNGHERIA.name), address: PARKING_UNGHERIA.address, coordinates: PARKING_UNGHERIA.coordinates })} />
          <SourceNote source={PARKING_UNGHERIA.source} verifiedAt={PARKING_UNGHERIA.verifiedAt} />
        </Card>
      </GuideSection>
    </GuideWorld>
  );
}

const styles = StyleSheet.create({ card: { gap: spacing.md }, actions: { gap: spacing.sm } });
