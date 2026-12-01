// Una spiaggia: intestazione toccabile (nome, fondo, distanza, riassunto) che apre «Come arrivare».
// Due tocchi al massimo per sapere come ci si arriva: scelta del filtro (facoltativo) e apertura.
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslations } from 'use-intl';

import { colors, spacing, touch } from '@/theme';
import { AppText, Card, Icon, PressableScale } from '@/ui';

import { ZINGARO, type Beach } from '../data';
import type { Coord } from '../sources';

import { HowToGet, type SectionT } from './kit';

export interface BeachCardProps {
  beach: Beach;
  /** Distanza in linea d'aria arrotondata, già calcolata da `listBeaches`. */
  straightKm: number;
  fullDay: boolean;
  /** Il pulsante «Apri in Mappe» della base della guida. */
  openInMaps?: (place: { name: string; coord: Coord }) => ReactNode;
  initiallyOpen?: boolean;
}

export function BeachCard({ beach, straightKm, fullDay, openInMaps, initiallyOpen = false }: BeachCardProps) {
  const t = useTranslations('app.guideSpiagge' as never) as unknown as SectionT;
  const [open, setOpen] = useState(initiallyOpen);
  const facts = [beach.ground ? t(`filters.${beach.ground.value}`) : null, t('card.distance', { km: straightKm })]
    .filter(Boolean)
    .join(' · ');

  return (
    <Card testID={`beach-${beach.id}`} style={styles.card}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`${beach.name}. ${facts}`}
        accessibilityHint={t('detail.howToTitle')}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((value) => !value)}
        scaleTo={0.99}
        style={styles.head}
      >
        <AppText variant="cardTitle" accessibilityRole="header">
          {beach.name}
        </AppText>
        <AppText variant="small" color="ombra70">
          {facts}
        </AppText>
        {fullDay ? (
          <View style={styles.flag}>
            <Icon name="clock" size={18} color={colors.soleScuro} />
            <AppText variant="small" color="soleScuro" style={styles.flagText}>
              {t('card.fullDay')}
            </AppText>
          </View>
        ) : null}
        {beach.reserve ? (
          <View style={styles.flag}>
            <Icon name="tips" size={18} color={colors.verde} />
            <AppText variant="small" color="verde" style={styles.flagText}>
              {t('card.reserve')}
            </AppText>
          </View>
        ) : null}
        <AppText variant="body">{t(`places.${beach.id}.summary`)}</AppText>
      </PressableScale>

      {open ? (
        <View style={styles.body}>
          {beach.id === 'zingaro' ? <ZingaroFacts t={t} /> : null}
          <HowToGet
            t={t}
            placeId={beach.id}
            transit={beach.transit}
            links={beach.links}
            fullDayKm={fullDay ? straightKm : undefined}
            openInMaps={openInMaps?.({ name: beach.name, coord: beach.coord })}
            sources={[...beach.sources, beach.coordSource, ...(beach.ground ? [beach.ground.source] : [])]}
          />
        </View>
      ) : null}
    </Card>
  );
}

/** Orari e sentieri scritti dalla riserva (riservazingaro.it). Il prezzo non c'è: si rimanda al sito. */
function ZingaroFacts({ t }: { t: SectionT }) {
  return (
    <View style={styles.zingaro}>
      <AppText variant="bodyStrong">{t('zingaro.hours')}</AppText>
      <AppText variant="small" color="ombra70">
        {t('zingaro.prices')}
      </AppText>
      <AppText variant="small" color="ombra70">
        {t('zingaro.entrances')}
      </AppText>
      <AppText variant="cardTitle" accessibilityRole="header" style={styles.trailsTitle}>
        {t('zingaro.trailsTitle')}
      </AppText>
      {ZINGARO.trails.map((trail) => (
        <View key={trail.id} style={styles.trail}>
          <AppText variant="body">{t(`zingaro.trails.${trail.id}`)}</AppText>
          <AppText variant="small" color="ombra70">
            {t('zingaro.trailLine', {
              km: String(trail.km).replace('.', ','),
              hours: String(trail.hours).replace('.', ','),
              oneWay: trail.oneWay ? t('zingaro.oneWay') : '',
            })}
          </AppText>
        </View>
      ))}
      <AppText variant="small" color="ombra70">
        {t('zingaro.water')}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  head: { gap: spacing.xs, minHeight: touch.min },
  flag: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
  flagText: { flex: 1 },
  body: { gap: spacing.lg, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.ombra12 },
  zingaro: { gap: spacing.sm },
  trailsTitle: { marginTop: spacing.sm },
  trail: { gap: spacing.xs },
});
