// Una giornata già pensata: tappe per parte del giorno. È un nostro consiglio, non un orario.
import { StyleSheet, View } from 'react-native';
import { useTranslations } from 'use-intl';

import { spacing } from '@/theme';
import { AppText, Card } from '@/ui';

import type { SectionT } from '../../spiagge/ui/kit';
import type { ResolvedItinerary } from '../logic';

export function ItineraryCard({ itinerary }: { itinerary: ResolvedItinerary }) {
  const t = useTranslations('app.guideGite' as never) as unknown as SectionT;
  return (
    <Card testID={`itinerary-${itinerary.id}`} style={styles.card} accessible={false}>
      <AppText variant="cardTitle" accessibilityRole="header">
        {t(`itineraries.${itinerary.id}.title`)}
      </AppText>
      <View style={styles.stops}>
        {itinerary.stops.map((stop) => (
          <AppText key={`${stop.kind}-${stop.id}`} variant="body">
            <AppText variant="bodyStrong">{t(`parts.${stop.part}`)}</AppText>
            {' · '}
            {stop.name}
          </AppText>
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
});
