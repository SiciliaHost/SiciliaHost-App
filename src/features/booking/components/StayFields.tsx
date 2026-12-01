// «Date e ospiti» in un solo gruppo, come sul sito: arrivo e partenza affiancati (il tocco apre
// il calendario lì sotto) e il numero di ospiti.
import { Pressable, StyleSheet, View } from 'react-native';

import type { BlockedNights } from '@/site/api';
import { nightsBetween } from '@/site/availability';
import { colors, radius, spacing, touch } from '@/theme';
import { AppText, Button } from '@/ui';

import { announce, useStayDay, useT } from '../format';
import { EMPTY_RANGE, isCompleteRange, type DateRange } from '../logic/stay';
import { RangeCalendar } from './RangeCalendar';
import { RoundButton } from './RoundButton';

export interface StayFieldsProps {
  range: DateRange;
  onRangeChange: (range: DateRange) => void;
  calendarOpen: boolean;
  onCalendarOpenChange: (open: boolean) => void;
  blocked: BlockedNights[];
  today: string;
  guests: number;
  /** Senza capienza (o per una sola persona) non c'è niente da scegliere. */
  maxGuests?: number;
  onGuestsChange: (guests: number) => void;
}

export function StayFields({ range, onRangeChange, calendarOpen, onCalendarOpenChange, blocked, today, guests, maxGuests, onGuestsChange }: StayFieldsProps) {
  const t = useT('bookingWidget');
  const s = useT('searchBar');
  const a = useT('app.booking.calendar');
  const stayDay = useStayDay();
  const complete = isCompleteRange(range);
  const choosesGuests = !!maxGuests && maxGuests > 1;

  const cell = (label: string, date: string, second: boolean) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${date ? stayDay(date) : a('datesEmpty')}`}
      accessibilityHint={a('change')}
      accessibilityState={{ expanded: calendarOpen }}
      onPress={() => onCalendarOpenChange(!calendarOpen || !complete)}
      style={({ pressed }) => [styles.dateCell, second && styles.dateCellSecond, pressed && styles.pressed]}
    >
      <AppText variant="caption">{label}</AppText>
      {date ? (
        <AppText variant="date">{stayDay(date)}</AppText>
      ) : (
        <AppText variant="small" color="ombra45">
          {a('datesEmpty')}
        </AppText>
      )}
    </Pressable>
  );

  return (
    <View style={styles.group}>
      <View style={styles.dates}>
        {cell(t('checkInLabel'), range.checkIn, false)}
        {cell(t('checkOutLabel'), range.checkOut, true)}
      </View>

      {calendarOpen ? (
        <View style={styles.calendar}>
          <AppText variant="small" color="ombra70" accessibilityLiveRegion="polite" style={styles.calendarText}>
            {!range.checkIn || complete ? s('pickCheckIn') : s('pickCheckOut')}
          </AppText>
          <RangeCalendar
            range={range}
            blocked={blocked}
            today={today}
            onChange={(next) => {
              onRangeChange(next);
              // Completato il soggiorno il calendario ha finito il suo lavoro.
              if (isCompleteRange(next)) onCalendarOpenChange(false);
            }}
          />
          <View style={[styles.calendarActions, styles.calendarText]}>
            {range.checkIn ? <Button variant="link" label={s('clearDates')} onPress={() => onRangeChange(EMPTY_RANGE)} /> : null}
            {complete ? <Button variant="link" label={a('done')} onPress={() => onCalendarOpenChange(false)} /> : null}
          </View>
        </View>
      ) : complete ? (
        <AppText variant="small" color="ombra70" style={styles.nights}>
          {s('nights', { nights: nightsBetween(range.checkIn, range.checkOut) })}
        </AppText>
      ) : null}

      {choosesGuests ? (
        <View style={styles.guests}>
          <View style={styles.guestsText}>
            <AppText variant="caption">{t('guestsLabel')}</AppText>
            <AppText accessibilityLiveRegion="polite">{s('guestsCount', { count: guests })}</AppText>
          </View>
          <RoundButton shape="minus" label={s('guestsFewer')} disabled={guests <= 1} onPress={() => {
              onGuestsChange(guests - 1);
              announce(s('guestsCount', { count: guests - 1 }));
            }} />
          <RoundButton shape="plus" label={s('guestsMore')} disabled={guests >= maxGuests} onPress={() => {
              onGuestsChange(guests + 1);
              announce(s('guestsCount', { count: guests + 1 }));
            }} />
        </View>
      ) : guests > 1 ? (
        <View style={styles.guests}>
          <AppText>{s('guestsCount', { count: guests })}</AppText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { borderWidth: 1, borderColor: colors.ombra45, borderRadius: radius.window, backgroundColor: colors.calcePuro },
  dates: { flexDirection: 'row' },
  dateCell: { flex: 1, minHeight: touch.button, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, gap: 2, borderTopLeftRadius: radius.window },
  dateCellSecond: { borderLeftWidth: 1, borderLeftColor: colors.ombra25, borderTopLeftRadius: 0, borderTopRightRadius: radius.window },
  pressed: { backgroundColor: colors.ombra12 },
  // Niente margine laterale: a 360 dp ogni giorno è largo più di 45 pt.
  calendar: { borderTopWidth: 1, borderTopColor: colors.ombra25, paddingVertical: spacing.sm, gap: spacing.sm },
  calendarText: { paddingHorizontal: spacing.md },
  calendarActions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  nights: { paddingHorizontal: spacing.md, paddingBottom: spacing.sm },
  guests: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.ombra25,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: touch.button,
  },
  guestsText: { flex: 1, gap: 2 },
});
