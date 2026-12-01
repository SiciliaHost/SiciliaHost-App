// Mondo «musei»: luoghi di cultura di Palermo e Monreale con «aperto ora / prossima apertura»
// (ultimo ingresso, stagioni, festivi), mappa, filtri (chiese, musei, palazzi, UNESCO),
// biglietti ufficiali, domeniche gratuite e due giri a piedi. Dati e fonti: `data.ts`.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';
import { AppText, Button, MapView, type MapPin } from '@/ui';

import { GuideSection, GuideWorld } from '../../components/GuideWorld';
import { useGuideT } from '../../useT';

import { isFirstSunday } from './calendar';
import { MUSEUM_PLACES } from './data';
import { FilterChips, ToggleChip } from './FilterChips';
import { FreeSundaySection } from './FreeSundaySection';
import { ItinerarySection } from './ItinerarySection';
import { filterPlaces, MUSEUM_FILTERS, sortForNow, todayInRome, type MuseumFilter } from './logic';
import { MuseumCard } from './MuseumCard';
import { useNow } from './useNow';

export function MuseiScreen({ now: fixedNow }: { now?: Date }) {
  const a = useGuideT('worlds.musei');
  const now = useNow(60_000, fixedNow);
  const [filter, setFilter] = useState<MuseumFilter>('all');
  const [openOnly, setOpenOnly] = useState(false);

  const visible = sortForNow(filterPlaces(MUSEUM_PLACES, filter, openOnly ? { openNowAt: now } : {}), now);
  const pins: MapPin[] = visible.map((place) => ({ id: place.id, lat: place.coordinates.lat, lng: place.coordinates.lng, label: place.short, accessibilityLabel: place.name }));
  const firstSunday = isFirstSunday(todayInRome(now));

  const freeSunday = (
    <GuideSection title={a('freeSunday.title')} testID="museums-section-free">
      <FreeSundaySection now={now} />
    </GuideSection>
  );

  return (
    <GuideWorld world="musei" testID="route:guida/musei">
      {firstSunday ? freeSunday : null}

      <GuideSection title={a('itinerary.title')} description={a('itinerary.description')} testID="museums-section-itinerary">
        <ItinerarySection now={now} />
      </GuideSection>

      <GuideSection title={a('list.title')} description={a('list.description')} testID="museums-section-places">
        <FilterChips
          testID="museums-filter"
          accessibilityLabel={a('filters.label')}
          value={filter}
          onChange={setFilter}
          options={MUSEUM_FILTERS.map((id) => ({ id, label: a(`filters.${id}`) }))}
        />
        {filter === 'unesco' ? (
          <AppText variant="small" color="ombra70" testID="museums-unesco-note">
            {a('list.unesco')}
          </AppText>
        ) : null}
        <ToggleChip testID="museums-open-now" label={a('filters.openNow')} value={openOnly} onChange={setOpenOnly} />
        <AppText variant="small" color="ombra70" accessibilityLiveRegion="polite" testID="museums-count">
          {a('list.count', { count: visible.length })}
        </AppText>

        {pins.length > 0 ? <MapView mode="pins" pins={pins} accessibilityLabel={a('list.mapLabel')} /> : null}

        {visible.length === 0 ? (
          <View style={styles.empty} testID="museums-empty">
            <AppText color="ombra70">{a('list.empty')}</AppText>
            <Button
              variant="secondary"
              label={a('list.reset')}
              onPress={() => {
                setFilter('all');
                setOpenOnly(false);
              }}
            />
          </View>
        ) : (
          visible.map((place) => <MuseumCard key={place.id} place={place} now={now} />)
        )}
      </GuideSection>

      {firstSunday ? null : freeSunday}
    </GuideWorld>
  );
}

const styles = StyleSheet.create({
  empty: { gap: spacing.md },
});
