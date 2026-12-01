// Il foglio delle date: il calendario di Esplora, per un giorno (un tocco) o un intervallo (due).
// Il pulsante in fondo dice quanti eventi ci sono in quei giorni; è l'unico invito corallo.
import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { RangeCalendar } from '@/features/explore/components/RangeCalendar';
import { Sheet } from '@/features/explore/components/Sheet';
import { todayInRome } from '@/site/stay';
import { Button } from '@/ui';

import { useT } from '../useT';
import type { DayRange } from './eventsModel';

export interface DatesSheetProps {
  value: DayRange | null;
  /** Quanti eventi ci sono se si sceglie questo intervallo (o nessuna data). */
  countFor: (range: DayRange | null) => number;
  onApply: (range: DayRange | null) => void;
  onClose: () => void;
  /** «Oggi» per il calendario; di norma quello di Roma. */
  today?: string;
}

export function DatesSheet({ value, countFor, onApply, onClose, today = todayInRome() }: DatesSheetProps) {
  const a = useT('app.events.calendar');
  const [dates, setDates] = useState({ checkIn: value?.from ?? '', checkOut: value && value.to !== value.from ? value.to : '' });

  const range: DayRange | null = dates.checkIn ? { from: dates.checkIn, to: dates.checkOut || dates.checkIn } : null;
  const count = countFor(range);

  return (
    <Sheet
      testID="dates-sheet"
      title={a('title')}
      onClose={onClose}
      footer={<Button label={!range ? a('showAll') : count === 0 ? a('none') : a('show', { count })} onPress={() => onApply(range)} style={styles.show} />}
    >
      <RangeCalendar
        today={today}
        checkIn={dates.checkIn}
        checkOut={dates.checkOut}
        onChange={(checkIn, checkOut) => setDates({ checkIn, checkOut })}
        texts={{ start: a('start'), end: a('end'), pickStart: a('pickStart'), pickEnd: a('pickEnd'), clear: a('clear') }}
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({ show: { flex: 1 } });
