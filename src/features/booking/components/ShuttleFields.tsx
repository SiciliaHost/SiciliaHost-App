// Navetta facoltativa dall'aeroporto (si paga all'autista): arrivo e partenza, aeroporto,
// orario del volo e prezzo indicato per corsa. Stesse scelte di ShuttleOption del sito.
import { Pressable, StyleSheet, View } from 'react-native';

import { SHUTTLE_AIRPORTS, type ShuttleDirection } from '@/site/shuttle';
import { colors, radius, spacing, touch } from '@/theme';
import { AppText, Input, selectionHaptic } from '@/ui';

import { useMoney, useT } from '../format';
import { formatTimeInput, SHUTTLE_DIRECTIONS, tripQuote, type ShuttleFormState, type TripChoice } from '../logic/shuttle';
import type { DateRange } from '../logic/stay';
import { SwitchRow } from './SwitchRow';
import { TicketText } from './TicketText';

export interface ShuttleFieldsProps {
  state: ShuttleFormState;
  onChange: (state: ShuttleFormState) => void;
  range: DateRange;
  /** Corse con un orario da correggere (dopo un tentativo di invio). */
  invalid: ShuttleDirection[];
}

export function ShuttleFields({ state, onChange, range, invalid }: ShuttleFieldsProps) {
  const t = useT('shuttle');
  const a = useT('app.booking.fields');
  const money = useMoney();
  const setTrip = (direction: ShuttleDirection, patch: Partial<TripChoice>) =>
    onChange({ ...state, [direction]: { ...state[direction], ...patch } });

  return (
    <View style={styles.box}>
      <SwitchRow label={t('optionLabel')} hint={t('optionHint')} value={state.on} onChange={(on) => onChange({ ...state, on })} />
      {state.on ? (
        <View style={styles.trips}>
          {SHUTTLE_DIRECTIONS.map((direction) => {
            const choice = state[direction];
            const title = t(`direction.${direction}`);
            const quote = tripQuote(direction, choice, range);
            return (
              <View key={direction} style={styles.trip}>
                <AppText variant="bodyStrong" accessibilityRole="header">
                  {title}
                </AppText>
                <View style={styles.choices} accessibilityRole="radiogroup" accessibilityLabel={`${title}: ${t('airportLabel')}`}>
                  {[...SHUTTLE_AIRPORTS, 'none' as const].map((airport) => {
                    const name = airport === 'none' ? t('airportNone') : t(`airport.${airport}`);
                    const checked = choice.airport === airport;
                    return (
                      <Pressable
                        key={airport}
                        accessibilityRole="radio"
                        accessibilityState={{ checked }}
                        accessibilityLabel={`${title}: ${name}`}
                        onPress={() => {
                          selectionHaptic();
                          setTrip(direction, { airport });
                        }}
                        style={({ pressed }) => [styles.choice, checked && styles.choiceChecked, pressed && styles.pressed]}
                      >
                        <AppText variant="small" color={checked ? 'calce' : 'ombra'}>
                          {name}
                        </AppText>
                      </Pressable>
                    );
                  })}
                </View>
                {choice.airport !== 'none' ? (
                  <Input
                    label={a('timeLabel')}
                    accessibilityLabel={`${title}: ${a('timeLabel')}`}
                    value={choice.time}
                    onChangeText={(raw) => setTrip(direction, { time: formatTimeInput(raw) })}
                    placeholder={a('timePlaceholder')}
                    keyboardType="number-pad"
                    maxLength={5}
                    error={invalid.includes(direction) ? a('timeInvalid') : null}
                  />
                ) : null}
                {quote ? (
                  <TicketText
                    variant="small"
                    color="ombra70"
                    text={[
                      t(quote.estimated ? 'priceFrom' : 'price', { amount: quote.price }),
                      ...(quote.estimated ? [t('estimatedHint')] : []),
                    ].join(' · ')}
                    figures={[money(quote.price)]}
                  />
                ) : null}
              </View>
            );
          })}
          <AppText variant="small" color="ombra70">
            {t('payDriver')}
          </AppText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: spacing.md },
  trips: { gap: spacing.lg },
  trip: { gap: spacing.sm },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  choice: {
    minHeight: touch.min,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.ombra25,
    backgroundColor: colors.calcePuro,
  },
  choiceChecked: { backgroundColor: colors.ombra, borderColor: colors.ombra },
  pressed: { opacity: 0.7 },
});
