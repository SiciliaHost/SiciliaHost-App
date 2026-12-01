// I filtri dei risultati, gli stessi del sito: prezzo a notte, camere, servizi. Valgono subito.
import { StyleSheet, View } from 'react-native';

import { BEDROOM_OPTIONS, activeFilterCount, NO_STAY_FILTERS, PRICE_BANDS, type StayFilters } from '@/site/stayFilters';
import { AMENITY_KEYS, type AmenityKey } from '@/site/types';
import { spacing } from '@/theme';
import { AppText, Button } from '@/ui';

import { useT } from '../i18n';
import { Chip } from './Controls';
import { Sheet } from './Sheet';

export interface FilterSheetProps {
  filters: StayFilters;
  onChange: (filters: StayFilters) => void;
  resultCount: number;
  onClose: () => void;
}

export function FilterSheet({ filters, onChange, resultCount, onClose }: FilterSheetProps) {
  const t = useT('filters');
  const amenities = useT('amenities');

  const toggle = (key: AmenityKey) =>
    onChange({
      ...filters,
      amenities: filters.amenities.includes(key) ? filters.amenities.filter((k) => k !== key) : [...filters.amenities, key],
    });

  const group = (title: string, children: React.ReactNode) => (
    <View style={styles.group}>
      <AppText variant="bodyStrong" accessibilityRole="header">
        {title}
      </AppText>
      <View style={styles.chips}>{children}</View>
    </View>
  );

  return (
    <Sheet
      testID="filter-sheet"
      title={t('title')}
      onClose={onClose}
      footer={
        <>
          <Button label={t('reset')} variant="link" disabled={activeFilterCount(filters) === 0} onPress={() => onChange(NO_STAY_FILTERS)} />
          <Button label={t('showStays', { count: resultCount })} variant="secondary" onPress={onClose} style={styles.show} />
        </>
      }
    >
      {group(
        t('priceTitle'),
        <>
          <Chip label={t('priceAny')} selected={filters.band === null} onPress={() => onChange({ ...filters, band: null })} />
          {PRICE_BANDS.map((_, i) => (
            <Chip key={i} label={t(`price${i}`)} selected={filters.band === i} onPress={() => onChange({ ...filters, band: i })} />
          ))}
        </>
      )}
      {group(
        t('bedroomsTitle'),
        <>
          <Chip label={t('bedroomsAny')} selected={filters.bedrooms === null} onPress={() => onChange({ ...filters, bedrooms: null })} />
          {BEDROOM_OPTIONS.map((n) => (
            <Chip key={n} label={t(`bedrooms${n}`)} selected={filters.bedrooms === n} onPress={() => onChange({ ...filters, bedrooms: n })} />
          ))}
        </>
      )}
      {group(
        t('amenitiesTitle'),
        AMENITY_KEYS.map((key) => <Chip key={key} label={amenities(key)} selected={filters.amenities.includes(key)} onPress={() => toggle(key)} />)
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  show: { flex: 1 },
});
