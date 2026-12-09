// La scheda di un luogo di cultura: dati base dalla `PlaceCard` della Guida, sopra aggiungo ciò
// che solo i luoghi di cultura hanno: ultimo ingresso, stagioni, prima domenica gratuita,
// orari della settimana, prezzo e biglietti ufficiali, parti con orari propri.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useFormatter } from 'use-intl';

import { colors, radius, spacing } from '@/theme';
import { AppText, Button, Icon, RoundAction } from '@/ui';

import { PlaceCard } from '../../components/PlaceCard';
import { SourceNote } from '../../components/SourceNote';
import type { GuidePlace } from '../../model';
import { useGuideActions } from '../../useGuideActions';
import { useGuideT, type GuideTranslate } from '../../useT';

import { freeToday, todayInRome } from './logic';
import { placeStatus, slotsLabel, weekTable, type Schedule } from './schedule';
import { describeStatus, StatusRow } from './status';
import { Tag } from './Tag';
import type { MuseumPlace, Price } from './types';

export function toGuidePlace(place: MuseumPlace): GuidePlace {
  return {
    id: place.id,
    name: place.name,
    zone: place.zone,
    coordinates: place.coordinates,
    address: place.address,
    phone: place.phone,
    officialUrl: place.officialUrl,
    source: place.source,
    verifiedAt: place.verifiedAt,
  };
}

type Money = (value: number) => string;

export function priceText(price: Price, a: GuideTranslate, money: Money): string | null {
  switch (price.kind) {
    case 'none':
      return null;
    case 'free':
      return a('price.free');
    case 'paid':
      return a('price.paid', { price: money(price.fullEur) });
    case 'range':
      return a('price.range', { from: money(price.fromEur), to: money(price.toEur) });
  }
}

function WeekTable({ schedule, now, testID }: { schedule: Schedule; now: Date; testID: string }) {
  const c = useGuideT('common');
  const a = useGuideT('worlds.musei');
  const today = todayInRome(now);
  const rows = weekTable(schedule, today);
  return (
    <View style={styles.week} testID={testID}>
      {rows.map((row) => {
        const label = row.slots === null ? a('status.verifySeasonShort') : (slotsLabel(row.slots) ?? a('actions.closedDay'));
        const isToday = row.date === today;
        return (
          <View key={row.date} style={[styles.weekRow, isToday && styles.weekToday]} accessible accessibilityLabel={`${c(`weekday.${row.weekday}`)}: ${label}`}>
            <AppText variant="small" color={isToday ? 'ombra' : 'ombra70'} style={styles.weekDay}>
              {c(`weekday.${row.weekday}`)}
            </AppText>
            <AppText variant="small" color={row.slots && row.slots.length > 0 ? 'ombra' : 'ombra70'} style={styles.weekSlots}>
              {label}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}

export interface MuseumCardProps {
  place: MuseumPlace;
  now: Date;
}

export function MuseumCard({ place, now }: MuseumCardProps) {
  const c = useGuideT('common');
  const a = useGuideT('worlds.musei');
  const p = useGuideT(`worlds.musei.places.${place.id}`);
  const format = useFormatter();
  const { openLink } = useGuideActions();
  const [showWeek, setShowWeek] = useState(false);
  const day = todayInRome(now);
  const money: Money = (value) => format.number(value, { style: 'currency', currency: 'EUR', minimumFractionDigits: Number.isInteger(value) ? 0 : 2 });

  const main = describeStatus(placeStatus(place.schedule, now), c, a);
  const free = freeToday(place.schedule, day);
  const price = priceText(place.price, a, money);
  const testID = `museum:${place.id}`;

  return (
    <PlaceCard
      place={toGuidePlace(place)}
      now={now}
      testID={testID}
      extraActions={place.ticketUrl ? <RoundAction icon="ticket" label={c('tickets')} hint={c('ticketsHint')} onPress={() => openLink(place.ticketUrl!)} testID={`${testID}-tickets`} /> : null}
    >
      {place.unesco || free ? (
        <View style={styles.tags}>
          {place.unesco ? <Tag label={a('badge.unesco')} /> : null}
          {free ? <Tag tone="good" label={free.needsBooking ? a('badge.freeTodayBooking') : a('badge.freeToday')} testID={`${testID}-free`} /> : null}
        </View>
      ) : null}

      <AppText variant="small">{p('summary')}</AppText>

      <StatusRow text={main.text} tone={main.tone} testID={`${testID}-status`} />
      {p.has('hoursNote') ? (
        <AppText variant="small" color="ombra70">
          {p('hoursNote')}
        </AppText>
      ) : null}

      {price ? (
        <View style={styles.row}>
          <Icon name="price" size={18} />
          <AppText variant="small" style={styles.grow}>
            {price}
          </AppText>
        </View>
      ) : null}
      {p.has('priceNote') ? (
        <AppText variant="small" color="ombra70">
          {p('priceNote')}
        </AppText>
      ) : null}

      {place.areas?.map((area) => {
        const status = describeStatus(placeStatus(area.schedule, now), c, a);
        const areaFree = freeToday(area.schedule, day);
        const areaPrice = priceText(area.price, a, money);
        return (
          <View key={area.id} style={styles.area} testID={`${testID}-area:${area.id}`}>
            <AppText variant="small" accessibilityRole="header">
              {p(`areas.${area.id}`)}
            </AppText>
            <StatusRow text={status.text} tone={status.tone} />
            {areaFree ? <Tag tone="good" label={a('badge.freeToday')} /> : areaPrice ? <AppText variant="small" color="ombra70">{areaPrice}</AppText> : null}
            {area.ticketUrl ? <Button variant="link" label={a('actions.tickets')} onPress={() => openLink(area.ticketUrl!)} /> : null}
          </View>
        );
      })}

      <Button
        variant="link"
        label={showWeek ? a('actions.weekHide') : a('actions.week')}
        accessibilityHint={place.name}
        onPress={() => setShowWeek((v) => !v)}
        testID={`${testID}-week-toggle`}
      />
      {showWeek ? <WeekTable schedule={place.schedule} now={now} testID={`${testID}-week`} /> : null}

      {place.moreSources?.map((more) => (
        <SourceNote key={more.source} source={more.source} verifiedAt={more.verifiedAt} />
      ))}
    </PlaceCard>
  );
}


const styles = StyleSheet.create({
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  grow: { flex: 1 },
  area: { gap: spacing.xs, paddingTop: spacing.sm },
  week: { gap: spacing.xs },
  weekRow: { flexDirection: 'row', gap: spacing.md, paddingVertical: spacing.xs, paddingHorizontal: spacing.sm, borderRadius: radius.postcard },
  weekToday: { backgroundColor: colors.verdeVelo },
  weekDay: { width: 104 },
  weekSlots: { flex: 1 },
});
