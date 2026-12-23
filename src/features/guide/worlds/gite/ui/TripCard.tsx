// Una gita: la scheda luogo della guida (`PlaceCard`) con, dentro, il riassunto e il tempo
// consigliato, e un pulsante che apre «Cosa vedere» e «Come arrivare». Il tempo «che serve» è un
// consiglio nostro e lo dice.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, spacing, touch } from '@/theme';
import { AppText, Button, Icon } from '@/ui';

import { catalogPlace } from '../../../catalog/data';
import { PlaceCard } from '../../../components/PlaceCard';
import { PlaceLink } from '../../../components/PlaceLink';
import { useGuideT } from '../../../useT';
import { HowToGet } from '../../spiagge/ui/kit';
import type { Trip, TripId } from '../data';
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

  return (
    <PlaceCard place={trip} now={now} testID={`trip-${trip.id}`}>
      <TripFacts trip={trip} />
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
          <TripSee trip={trip} />

          <HowToGet t={t} placeId={trip.id} transit={trip.transit} links={trip.links.filter((link) => link.url !== trip.officialUrl)} sources={[...trip.sources, trip.coordSource]} />

          <TripBeachLink trip={trip} onOpenBeach={onOpenBeach} />

          <TripItineraries tripId={trip.id} />
        </View>
      ) : null}
    </PlaceCard>
  );
}

/** Mezza giornata o giornata intera, e la distanza su strada se una fonte la scrive. */
export function TripFacts({ trip }: { trip: Trip }) {
  const t = useGuideT('worlds.gite');
  return (
    <AppText variant="small" color="ombra70">
      {[t(`card.commitment.${trip.commitment.value}`), trip.roadKm ? t('card.roadKm', { km: trip.roadKm.km }) : null].filter(Boolean).join(' · ')}
    </AppText>
  );
}

/** Luoghi citati in «Cosa vedere» che hanno una scheda propria. */
export const TRIP_SEE_PLACES: Partial<Record<TripId, readonly string[]>> = { monreale: ['monreale-duomo'] };

export function TripSee({ trip, hideTimings = false }: { trip: Trip; hideTimings?: boolean }) {
  const t = useGuideT('worlds.gite');
  return (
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
      {(TRIP_SEE_PLACES[trip.id] ?? []).map((id) => (
        <PlaceLink key={id} id={id} />
      ))}
      {(hideTimings ? [] : trip.timings).map((timing) => (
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
  );
}

/** La spiaggia collegata. Se sta sulla stessa scheda (Cefalù, Zingaro) il nome in cima ci porta già. */
export function TripBeachLink({ trip, onOpenBeach }: { trip: Trip; onOpenBeach?: (beachId: string) => void }) {
  const t = useGuideT('worlds.gite');
  const { beachId } = trip;
  if (!beachId) return null;
  if (catalogPlace(beachId)) return beachId === trip.id ? null : <PlaceLink id={beachId}>{t('detail.beachLink')}</PlaceLink>;
  return onOpenBeach ? <Button variant="link" label={t('detail.beachLink')} onPress={() => onOpenBeach(beachId)} style={styles.beachLink} /> : null;
}

export function TripItineraries({ tripId }: { tripId: string }) {
  const t = useGuideT('worlds.gite');
  const days = itinerariesOf(tripId);
  if (days.length === 0) return null;
  return (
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
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.lg, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.ombra12 },
  group: { gap: spacing.sm },
  line: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  lineText: { flex: 1 },
  beachLink: { alignSelf: 'flex-start', minHeight: touch.min, paddingHorizontal: 0 },
});
