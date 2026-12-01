// Una gita: intestazione toccabile (nome, tempo consigliato, distanza, riassunto) che apre
// «Cosa vedere» e «Come arrivare». Il tempo «che serve» è un consiglio nostro e lo dice.
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslations } from 'use-intl';

import { colors, spacing, touch } from '@/theme';
import { AppText, Card, Icon, PressableScale } from '@/ui';

import { HowToGet, type SectionT } from '../../spiagge/ui/kit';
import type { Coord } from '../../spiagge/sources';
import type { Trip } from '../data';
import { itinerariesOf } from '../logic';

export interface TripCardProps {
  trip: Trip;
  straightKm: number;
  openInMaps?: (place: { name: string; coord: Coord }) => ReactNode;
  /** Apre la scheda della spiaggia collegata (nella sezione Spiagge). */
  onOpenBeach?: (beachId: string) => void;
  initiallyOpen?: boolean;
}

export function TripCard({ trip, straightKm, openInMaps, onOpenBeach, initiallyOpen = false }: TripCardProps) {
  const t = useTranslations('app.guideGite' as never) as unknown as SectionT;
  const [open, setOpen] = useState(initiallyOpen);
  const commitment = t(`card.commitment.${trip.commitment.value}`);
  const facts = `${commitment} · ${t('card.distance', { km: straightKm })}`;
  const days = itinerariesOf(trip.id);

  return (
    <Card testID={`trip-${trip.id}`} style={styles.card}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`${trip.name}. ${facts}`}
        accessibilityHint={t('detail.seeTitle')}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((value) => !value)}
        scaleTo={0.99}
        style={styles.head}
      >
        <AppText variant="cardTitle" accessibilityRole="header">
          {trip.name}
        </AppText>
        <AppText variant="small" color="ombra70">
          {facts}
        </AppText>
        <AppText variant="body">{t(`places.${trip.id}.summary`)}</AppText>
      </PressableScale>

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

          <HowToGet
            t={t}
            placeId={trip.id}
            transit={trip.transit}
            links={trip.links}
            openInMaps={openInMaps?.({ name: trip.name, coord: trip.coord })}
            sources={[...trip.sources, trip.coordSource]}
          />

          {trip.beachId && onOpenBeach ? (
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={t('detail.beachLink')}
              onPress={() => onOpenBeach(trip.beachId!)}
              scaleTo={0.98}
              style={styles.beachLink}
            >
              <AppText variant="button" style={styles.underline}>
                {t('detail.beachLink')}
              </AppText>
            </PressableScale>
          ) : null}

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
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  head: { gap: spacing.xs, minHeight: touch.min },
  body: { gap: spacing.lg, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.ombra12 },
  group: { gap: spacing.sm },
  line: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  lineText: { flex: 1 },
  beachLink: { minHeight: touch.min, justifyContent: 'center', alignSelf: 'flex-start' },
  underline: { textDecorationLine: 'underline', textDecorationColor: colors.sole },
});
