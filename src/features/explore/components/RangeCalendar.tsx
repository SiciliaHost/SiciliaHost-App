// Il calendario di Esplora, uno solo per la ricerca e per la disponibilità di una casa: si tocca
// l'arrivo, poi la partenza. Con `blocked` le notti occupate non si scelgono; con `priceFor` ogni
// giorno libero mostra il prezzo indicativo di quella notte. Un mese per volta, dodici in avanti.
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { BlockedNights } from '@/api';
import { useLanguage } from '@/i18n';
import { monthGrid, nightsBetween } from '@/site/availability';
import { monthIndex, pickRangeDate } from '@/site/dateRange';
import { colors, radius, spacing } from '@/theme';
import { AppText, Button, selectionHaptic } from '@/ui';

import { dayState, lastSelectableDate, monthOf, MONTHS_AHEAD, type DayState } from '../calendar';
import { dateSpan, longDate, monthTitle, shortDate, weekdayInitials } from '../dates';
import { useT } from '../i18n';
import { RoundButton } from './Controls';

// Le caselle sono sette per riga: oltre questo ingrandimento le cifre non ci stanno più. Data,
// stato e prezzo restano per intero nell'etichetta letta dallo screen reader.
const MAX_CELL_SCALE = 1.3;
const NO_BLOCKED: BlockedNights[] = [];

/**
 * I testi di chi sceglie giorni e non un soggiorno (gli eventi): al posto di «arrivo/partenza» e
 * delle notti. Un solo giorno toccato è già una scelta valida; un secondo, più avanti, la estende.
 */
export interface RangeCalendarTexts {
  start: string;
  end: string;
  pickStart: string;
  pickEnd: string;
  clear: string;
}

export interface RangeCalendarProps {
  today: string;
  checkIn: string;
  checkOut: string;
  onChange: (checkIn: string, checkOut: string) => void;
  blocked?: BlockedNights[];
  priceFor?: (date: string) => number;
  texts?: RangeCalendarTexts;
}

export function RangeCalendar({ today, checkIn, checkOut, onChange, blocked = NO_BLOCKED, priceFor, texts }: RangeCalendarProps) {
  const { language } = useLanguage();
  const search = useT('searchBar');
  const calendar = useT('propertyPage.calendar');
  const first = monthIndex(today);
  const [offset, setOffset] = useState(() =>
    checkIn && checkIn >= today && checkIn <= lastSelectableDate(today) ? monthIndex(checkIn) - first : 0
  );

  const { year, month } = monthOf(first + offset);
  const cells = monthGrid(year, month);
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
  const picking = !!checkIn && !checkOut;
  const hasRange = !!checkIn && !!checkOut;

  const choose = (date: string) => {
    selectionHaptic();
    const next = pickRangeDate({ checkIn, checkOut }, date);
    onChange(next.checkIn, next.checkOut);
  };

  const accessibilityLabel = (date: string, state: DayState) =>
    [
      longDate(date, language),
      state.selected === 'start' ? (texts?.start ?? search('checkInLabel')) : null,
      state.selected === 'end' ? (texts?.end ?? search('checkOutLabel')) : null,
      state.taken && !state.past ? calendar('takenShort') : null,
      priceFor && !state.past && !state.taken && !state.checkOutOnly ? calendar('pricePerNight', { price: priceFor(date) }) : null,
    ]
      .filter(Boolean)
      .join(', ');

  return (
    <View style={styles.root}>
      <View style={styles.monthRow}>
        <RoundButton drawing="chevron" rotate={90} label={search('previousMonth')} disabled={offset === 0} onPress={() => setOffset(offset - 1)} />
        <AppText variant="cardTitle" align="center" accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.monthTitle}>
          {monthTitle(year, month, language)}
        </AppText>
        <RoundButton drawing="chevron" rotate={-90} label={search('nextMonth')} disabled={offset >= MONTHS_AHEAD - 1} onPress={() => setOffset(offset + 1)} />
      </View>

      <View>
        <View style={styles.week} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {weekdayInitials(language).map((initial, i) => (
            <AppText key={i} variant="caption" color="ombra45" align="center" maxFontSizeMultiplier={MAX_CELL_SCALE} style={styles.cell}>
              {initial}
            </AppText>
          ))}
        </View>
        {weeks.map((week, w) => (
          <View key={w} style={styles.week}>
            {week.map((cell, i) => {
              if (!cell) return <View key={i} style={styles.cell} />;
              const state = dayState(cell.date, { today, checkIn, checkOut, blocked });
              const selected = state.selected !== null;
              const struck = state.taken && !state.past;
              const price = priceFor && !state.past && !state.taken && !state.checkOutOnly ? priceFor(cell.date) : null;
              const textColor = selected ? 'calcePuro' : struck ? 'coralloFondo' : state.disabled ? 'ombra25' : 'ombra';
              return (
                <View key={cell.date} style={styles.cell}>
                  {state.inRange ? <View style={styles.band} /> : null}
                  {hasRange && selected ? <View style={[styles.band, state.selected === 'start' ? styles.bandStart : styles.bandEnd]} /> : null}
                  <Pressable
                    testID={`day-${cell.date}`}
                    accessibilityRole="button"
                    accessibilityLabel={accessibilityLabel(cell.date, state)}
                    accessibilityState={{ disabled: state.disabled, selected }}
                    disabled={state.disabled}
                    onPress={() => choose(cell.date)}
                    style={[styles.day, state.checkOutOnly && styles.checkOutOnly, cell.date === today && !selected && styles.today, selected && styles.selected]}
                  >
                    <AppText variant="date" color={textColor} maxFontSizeMultiplier={MAX_CELL_SCALE} style={struck && styles.struck}>
                      {cell.day}
                    </AppText>
                    {price !== null ? (
                      <AppText
                        variant="date"
                        color={selected ? 'calcePuro' : 'ombra70'}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        maxFontSizeMultiplier={MAX_CELL_SCALE}
                        style={styles.price}
                      >
                        {`€${price}`}
                      </AppText>
                    ) : null}
                  </Pressable>
                </View>
              );
            })}
          </View>
        ))}
      </View>

      <View style={styles.footer}>
        <View style={styles.summary} accessibilityLiveRegion="polite">
          {hasRange ? (
            <>
              <AppText variant="date">{dateSpan(checkIn, checkOut, language)}</AppText>
              {texts ? null : (
                <AppText variant="small" color="ombra70">
                  {search('nights', { nights: nightsBetween(checkIn, checkOut) })}
                </AppText>
              )}
            </>
          ) : texts && checkIn ? (
            <>
              <AppText variant="date">{shortDate(checkIn, language)}</AppText>
              <AppText variant="small" color="ombra70">
                {texts.pickEnd}
              </AppText>
            </>
          ) : (
            <AppText variant="small" color="ombra70">
              {picking ? (texts?.pickEnd ?? search('pickCheckOut')) : (texts?.pickStart ?? search('pickCheckIn'))}
            </AppText>
          )}
        </View>
        {checkIn ? <Button label={texts?.clear ?? search('clearDates')} variant="link" onPress={() => onChange('', '')} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.md },
  monthRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  monthTitle: { flex: 1, textTransform: 'capitalize' },
  week: { flexDirection: 'row' },
  cell: { flex: 1, paddingVertical: 2 },
  band: { position: 'absolute', top: 2, bottom: 2, left: 0, right: 0, backgroundColor: colors.soleVelo },
  bandStart: { left: '50%' },
  bandEnd: { right: '50%' },
  day: { minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill, borderWidth: 1, borderColor: 'transparent' },
  today: { borderColor: colors.ombra25 },
  checkOutOnly: { borderColor: colors.corallo },
  selected: { backgroundColor: colors.corallo, borderColor: colors.corallo },
  struck: { textDecorationLine: 'line-through' },
  price: { fontSize: 11, lineHeight: 14 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderTopWidth: 1, borderTopColor: colors.ombra12, paddingTop: spacing.sm },
  summary: { flex: 1 },
});
