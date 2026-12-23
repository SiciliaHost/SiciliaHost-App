// Una giornata già pensata: tappe per parte del giorno. È un nostro consiglio, non un orario.
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';
import { AppText, Card } from '@/ui';

import { PlaceLink } from '../../../components/PlaceLink';
import { useGuideT } from '../../../useT';
import type { ResolvedItinerary } from '../logic';

export function ItineraryCard({ itinerary }: { itinerary: ResolvedItinerary }) {
  const t = useGuideT('worlds.gite');
  return (
    <Card testID={`itinerary-${itinerary.id}`} style={styles.card} accessible={false}>
      <AppText variant="cardTitle" accessibilityRole="header">
        {t(`itineraries.${itinerary.id}.title`)}
      </AppText>
      <View style={styles.stops}>
        {itinerary.stops.map((stop) => (
          <View key={`${stop.kind}-${stop.id}`} style={styles.stop}>
            <AppText variant="bodyStrong">{`${t(`parts.${stop.part}`)} · `}</AppText>
            <PlaceLink id={stop.id}>{stop.name}</PlaceLink>
          </View>
        ))}
      </View>
      <AppText variant="small" color="ombra70">
        {t(`itineraries.${itinerary.id}.text`)}
      </AppText>
      {itinerary.legKm > 0 ? (
        <AppText variant="caption" color="ombra70">
          {t('legKm', { km: itinerary.legKm })}
        </AppText>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm },
  stops: { gap: spacing.xs },
  stop: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
});
