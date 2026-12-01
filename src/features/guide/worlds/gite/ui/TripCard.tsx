// Una gita: la scheda luogo della guida (`PlaceCard`) con, dentro, il riassunto e il tempo
// consigliato, e un pulsante che apre «Cosa vedere» e «Come arrivare». Il tempo «che serve» è un
// consiglio nostro e lo dice.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, spacing, touch } from '@/theme';
import { AppText, Button, Icon } from '@/ui';

import { PlaceCard } from '../../../components/PlaceCard';
import { useGuideT } from '../../../useT';
import { HowToGet } from '../../spiagge/ui/kit';
import type { Trip } from '../data';
import { itinerariesOf } from '../logic';

export interface TripCardProps {
  trip: Trip;
  /** Distanza in linea d'aria arrotondata (per l'avviso «giornata intera»). */
  straightKm?: number;
  /** Apre la scheda della spiaggia collegata (nella sezione Spiagge). */
  onOpenBeach?: (beachId: string) => void;
  initiallyOpen?: boolean;
  now?: Date;
}

export function TripCard({ trip, onOpenBeach, initiallyOpen = false, now }: TripCardProps) {
  const t = useGuideT('worlds.gite');
  const [open, setOpen] = useState(initiallyOpen);
  const days = itinerariesOf(trip.id);

  return (
    <PlaceCard place={trip} now={now} testID={`trip-${trip.id}`}>
      <AppText variant="small" color="ombra70">
        {[t(`card.commitment.${trip.commitment.value}`), trip.roadKm ? t('card.roadKm', { km: trip.roadKm.km }) : null].filter(Boolean).join(' · ')}
      </AppText>
      <AppText variant="body">{t(`places.${trip.id}.summary`)}</AppText>

      <Button
        variant="secondary"
        label={t(open ? 'detail.hideDetails' : 'detail.showDetails')}
        accessibilityHint={open ? undefined : t('detail.detailsHint')}
        onPress={() => setOpen((value) => !value)}
        testID={`trip-${trip.id}-details`}
      />

      {open ? (
        <View style={styles.body}>
          <View style={styles.group}>
            <AppText variant="bodyStrong" accessibilityRole="header">
              {t('detail.seeTitle')}
            </AppText>
            {trip.see.map((key) => (
              <View key={key} style={styles.line}>
                <Icon name="pin" size={18} />
                <AppText variant="body" style={styles.lineText}>
                  {t(`places.${trip.id}.see.${key}`)}
                </AppText>
              </View>
            ))}
            {trip.timings.map((timing) => (
              <View key={timing.key} style={styles.line}>
                <Icon name="clock" size={18} />
                <AppText variant="small" color="ombra70" style={styles.lineText}>
                  {t(`timings.${timing.key}`, { minutes: timing.minutes })}
                </AppText>
              </View>
            ))}
            <AppText variant="caption" color="ombra70">
              {t('card.advice')}
            </AppText>
          </View>

          <HowToGet t={t} placeId={trip.id} transit={trip.transit} links={trip.links.filter((link) => link.url !== trip.officialUrl)} sources={[...trip.sources, trip.coordSource]} />

          {trip.beachId && onOpenBeach ? <Button variant="link" label={t('detail.beachLink')} onPress={() => onOpenBeach(trip.beachId!)} style={styles.beachLink} /> : null}

          {days.length > 0 ? (
            <View style={styles.group}>
              <AppText variant="bodyStrong" accessibilityRole="header">
                {t('detail.itinerariesIn')}
              </AppText>
              {days.map((day) => (
                <AppText key={day.id} variant="small" color="ombra70">
                  {t(`itineraries.${day.id}.title`)}
                </AppText>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
    </PlaceCard>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.lg, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.ombra12 },
  group: { gap: spacing.sm },
  line: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  lineText: { flex: 1 },
  beachLink: { alignSelf: 'flex-start', minHeight: touch.min, paddingHorizontal: 0 },
});
