// Il foglio di ricerca: zona, date, ospiti, e l'unico invito corallo «Cerca». La zona si cerca
// per nome esatto (così filtra il server), perciò sotto il campo ci sono le zone che hanno case.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';
import { AppText, Button, Input } from '@/ui';

import { useT } from '../i18n';
import type { SearchQuery } from '../params';
import { Chip } from './Controls';
import { GuestStepper } from './GuestStepper';
import { RangeCalendar } from './RangeCalendar';
import { Sheet } from './Sheet';

export const MAX_SEARCH_GUESTS = 50; // lo stesso tetto di parseGuests

export interface SearchSheetProps {
  initial: SearchQuery;
  today: string;
  /** Le zone delle case pubblicate, scritte come le scrive l'host. */
  zones: string[];
  onSubmit: (query: SearchQuery) => void;
  onClose: () => void;
}

export function SearchSheet({ initial, today, zones, onSubmit, onClose }: SearchSheetProps) {
  const t = useT('searchBar');
  const a = useT('app.explore.search');
  const [zone, setZone] = useState(initial.zone ?? '');
  const [dates, setDates] = useState({ checkIn: initial.checkIn ?? '', checkOut: initial.checkOut ?? '' });
  const [guests, setGuests] = useState(initial.guests ?? 0);

  const typed = zone.trim().toLocaleLowerCase();
  const exact = zones.some((candidate) => candidate === zone);
  const suggestions = zones.filter((candidate) => !typed || exact || candidate.toLocaleLowerCase().includes(typed));

  const submit = () => {
    const query: SearchQuery = {};
    // Scritta a metà o con le maiuscole diverse: se è una zona nota, vale la sua grafia.
    const wanted = zones.find((candidate) => candidate.toLocaleLowerCase() === typed) ?? zone.trim();
    if (wanted) query.zone = wanted;
    if (dates.checkIn) query.checkIn = dates.checkIn;
    if (dates.checkOut) query.checkOut = dates.checkOut;
    if (guests > 0) query.guests = guests;
    onSubmit(query);
  };

  return (
    <Sheet
      testID="search-sheet"
      title={t('title')}
      onClose={onClose}
      footer={
        <>
          <Button
            label={t('clearAll')}
            variant="link"
            disabled={!zone && !dates.checkIn && guests === 0}
            onPress={() => {
              setZone('');
              setDates({ checkIn: '', checkOut: '' });
              setGuests(0);
            }}
          />
          <Button label={t('submit')} onPress={submit} style={styles.submit} />
        </>
      }
    >
      <View style={styles.group}>
        <Input
          label={t('zoneLabel')}
          placeholder={t('wherePlaceholder')}
          value={zone}
          onChangeText={setZone}
          returnKeyType="search"
          onSubmitEditing={submit}
          autoCorrect={false}
        />
        {suggestions.length > 0 ? (
          <View style={styles.chips} accessibilityLabel={a('zoneSuggestions')}>
            {suggestions.map((candidate) => (
              <Chip key={candidate} label={candidate} selected={candidate === zone} onPress={() => setZone(candidate === zone ? '' : candidate)} />
            ))}
          </View>
        ) : null}
      </View>
      <View style={styles.group}>
        <AppText variant="bodyStrong" accessibilityRole="header">
          {t('datesLabel')}
        </AppText>
        <RangeCalendar
          today={today}
          checkIn={dates.checkIn}
          checkOut={dates.checkOut}
          onChange={(checkIn, checkOut) => setDates({ checkIn, checkOut })}
        />
      </View>
      <GuestStepper value={guests} onChange={setGuests} max={MAX_SEARCH_GUESTS} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  submit: { flex: 1 },
});
