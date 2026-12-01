// Calendario del soggiorno, un mese alla volta, settimane da lunedì: primo tocco l'arrivo,
// secondo la partenza. I giorni occupati sono barrati.
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useFormatter } from 'use-intl';

import type { BlockedNights } from '@/site/api';
import { addDays, isNightBlocked, monthGrid, type MonthCell } from '@/site/availability';
import { monthIndex } from '@/site/dateRange';
import { colors, radius, spacing, touch } from '@/theme';
import { AppText, selectionHaptic } from '@/ui';

import { announce, useLongDay, useT } from '../format';
import { canEndOn, canStartOn, lastCheckInDate, pickStayDay, MAX_NIGHTS, type DateRange } from '../logic/stay';
import { RoundButton } from './RoundButton';

export interface RangeCalendarProps {
  range: DateRange;
  blocked: BlockedNights[];
  today: string;
  onChange: (range: DateRange) => void;
}

// Un lunedì qualunque: serve solo a scrivere i nomi dei giorni.
const A_MONDAY = '2024-01-01';

export function RangeCalendar({ range, blocked, today, onChange }: RangeCalendarProps) {
  const t = useT('searchBar');
  const a = useT('app.booking.calendar');
  const format = useFormatter();
  const longDay = useLongDay();
  const [month, setMonth] = useState(() => monthIndex(range.checkIn || today));

  const first = monthIndex(today);
  const last = monthIndex(addDays(lastCheckInDate(today), MAX_NIGHTS));
  const shown = Math.min(Math.max(month, first), last);
  const year = Math.floor(shown / 12);
  const cells = monthGrid(year, shown % 12);
  const weeks = Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7));
  const monthName = format.dateTime(new Date(Date.UTC(year, shown % 12, 1)), { month: 'long', year: 'numeric', timeZone: 'UTC' });

  // Il cambio di mese si annuncia a voce (su iOS la live region non c'è).
  const monthLabel = (index: number) =>
    format.dateTime(new Date(Date.UTC(Math.floor(index / 12), index % 12, 1)), { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const goTo = (index: number) => {
    setMonth(index);
    announce(monthLabel(index));
  };

  const day = (cell: MonthCell) => {
    const { date } = cell;
    const selectable = canEndOn(date, range, blocked) || canStartOn(date, blocked, today);
    const start = date === range.checkIn;
    const end = date === range.checkOut;
    const inside = !!range.checkOut && date > range.checkIn && date < range.checkOut;
    const selected = start || end;
    const taken = !selectable && !selected && date >= today && isNightBlocked(date, blocked);
    const full = longDay(date);
    const label = start
      ? a('dayCheckIn', { date: full })
      : end
        ? a('dayCheckOut', { date: full })
        : inside
          ? a('dayInStay', { date: full })
          : selectable
            ? full
            : a('dayUnavailable', { date: full });
    return (
      <Pressable
        testID={`day-${date}`}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: !selectable, selected: selected || inside }}
        disabled={!selectable}
        onPress={() => {
          selectionHaptic();
          onChange(pickStayDay(range, date, blocked, today));
        }}
        style={({ pressed }) => [styles.day, pressed && styles.dayPressed, selected && styles.daySelected]}
      >
        <AppText
          variant="date"
          align="center"
          color={selected ? 'calcePuro' : 'ombra'}
          maxFontSizeMultiplier={1.6}
          style={[!selectable && !selected && !inside && styles.dayOff, taken && styles.dayTaken]}
        >
          {cell.day}
        </AppText>
      </Pressable>
    );
  };

  return (
    <View style={styles.box}>
      <View style={styles.monthRow}>
        <RoundButton shape="previous" label={t('previousMonth')} disabled={shown <= first} onPress={() => goTo(shown - 1)} />
        <AppText variant="cardTitle" align="center" style={styles.monthName} accessibilityRole="header" accessibilityLiveRegion="polite">
          {monthName}
        </AppText>
        <RoundButton shape="next" label={t('nextMonth')} disabled={shown >= last} onPress={() => goTo(shown + 1)} />
      </View>

      <View style={styles.week} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {Array.from({ length: 7 }, (_, index) => (
          <AppText key={index} variant="caption" color="ombra45" align="center" numberOfLines={1} maxFontSizeMultiplier={1.4} style={styles.cell}>
            {format.dateTime(new Date(`${addDays(A_MONDAY, index)}T00:00:00Z`), { weekday: 'short', timeZone: 'UTC' })}
          </AppText>
        ))}
      </View>

      {weeks.map((week, index) => (
        <View key={`${shown}-${index}`} style={styles.week}>
          {week.map((cell, column) => {
            // La fascia Sole unisce i giorni fra arrivo e partenza.
            const date = cell?.date;
            const complete = !!range.checkOut;
            const band = !!date && complete && date >= range.checkIn && date <= range.checkOut;
            return (
              <View
                key={date ?? `empty-${column}`}
                style={[styles.cell, band && styles.band, band && date === range.checkIn && styles.bandStart, band && date === range.checkOut && styles.bandEnd]}
              >
                {cell ? day(cell) : null}
              </View>
            );
          })}
        </View>
      ))}

      {blocked.length > 0 ? (
        <AppText variant="small" color="ombra70">
          {a('blockedLegend')}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: spacing.xs },
  monthRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingBottom: spacing.xs },
  monthName: { flex: 1, textTransform: 'capitalize' },
  week: { flexDirection: 'row' },
  cell: { flex: 1 },
  band: { backgroundColor: colors.soleVelo },
  bandStart: { borderTopLeftRadius: radius.pill, borderBottomLeftRadius: radius.pill },
  bandEnd: { borderTopRightRadius: radius.pill, borderBottomRightRadius: radius.pill },
  day: { minHeight: touch.button, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill },
  dayPressed: { backgroundColor: colors.ombra12 },
  daySelected: { backgroundColor: colors.corallo },
  dayOff: { opacity: 0.35 },
  dayTaken: { textDecorationLine: 'line-through' },
});
