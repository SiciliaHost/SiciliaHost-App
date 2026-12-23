// Una spiaggia: la scheda luogo della guida (`PlaceCard`: nome, zona, aperto/chiuso, distanza,
// «Apri in Mappe», fonte) con, dentro, il riassunto, i dati propri delle spiagge e un pulsante che
// apre «Come arrivare». Mai più di due tocchi per sapere come ci si arriva.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, spacing } from '@/theme';
import { AppText, Button, Icon } from '@/ui';

import { PlaceCard } from '../../../components/PlaceCard';
import { useGuideT } from '../../../useT';

import { ZINGARO, type Beach } from '../data';

import { HowToGet } from './kit';

export interface BeachCardProps {
  beach: Beach;
  /** Distanza in linea d'aria arrotondata, già calcolata da `listBeaches`. */
  straightKm: number;
  fullDay: boolean;
  initiallyOpen?: boolean;
  now?: Date;
}

export function BeachCard({ beach, straightKm, fullDay, initiallyOpen = false, now }: BeachCardProps) {
  const t = useGuideT('worlds.spiagge');
  const [open, setOpen] = useState(initiallyOpen);
  return (
    <PlaceCard place={beach} now={now} testID={`beach-${beach.id}`}>
      <BeachFacts beach={beach} fullDay={fullDay} />
      <AppText variant="body">{t(`places.${beach.id}.summary`)}</AppText>

      <Button
        variant="secondary"
        label={t(open ? 'detail.hideHowTo' : 'detail.howToTitle')}
        accessibilityHint={open ? undefined : t('detail.howToHint')}
        onPress={() => setOpen((value) => !value)}
        testID={`beach-${beach.id}-howto`}
      />

      {open ? (
        <View style={styles.body}>
          {beach.id === 'zingaro' ? <ZingaroFacts /> : null}
          <HowToGet
            t={t}
            placeId={beach.id}
            transit={beach.transit}
            links={beach.links.filter((link) => link.url !== beach.officialUrl)}
            fullDayKm={fullDay ? straightKm : undefined}
            sources={[...beach.sources, beach.coordSource, ...(beach.ground ? [beach.ground.source] : [])]}
          />
        </View>
      ) : null}
    </PlaceCard>
  );
}

/** Fondo, distanza su strada e avvisi: gli stessi nell'elenco e nella scheda del luogo. */
export function BeachFacts({ beach, fullDay, hideRoad = false }: { beach: Beach; fullDay: boolean; hideRoad?: boolean }) {
  const t = useGuideT('worlds.spiagge');
  const facts = [beach.ground ? t(`filters.${beach.ground.value}`) : null, beach.roadKm && !hideRoad ? t('card.roadKm', { km: beach.roadKm.km }) : null].filter(Boolean).join(' · ');
  return (
    <>
      {facts ? (
        <AppText variant="small" color="ombra70">
          {facts}
        </AppText>
      ) : null}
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
    </>
  );
}

/** Sentieri scritti dalla riserva (riservazingaro.it). Il prezzo non c'è: si rimanda al sito. */
export function ZingaroFacts() {
  const t = useGuideT('worlds.spiagge');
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
  flag: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
  flagText: { flex: 1 },
  body: { gap: spacing.lg, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.ombra12 },
  zingaro: { gap: spacing.sm },
  trailsTitle: { marginTop: spacing.sm },
  trail: { gap: spacing.xs },
});
