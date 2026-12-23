// La scheda di un luogo: nome, zona, aperto/chiuso adesso, distanza, prezzo, e le tre azioni
// (Mappa, Chiama, Sito ufficiale). Mostra solo ciò che la fonte dice: un campo assente non si
// disegna. Un solo registro (navigazione); nessun pulsante corallo (l'invito della schermata
// resta uno solo, scelto da chi compone il mondo).
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useLanguage } from '@/i18n';
import { TransitButton } from '@/features/transit';
import { spacing } from '@/theme';
import { AppText, Card, Icon, RoundAction, RoundActionRow } from '@/ui';

import { distanceLabel, PALERMO_CENTER } from '../geo';
import { useGuideText } from '../localized';
import { isInAmatArea } from '../transitZone';
import type { GuideOrigin, GuidePlace } from '../model';
import { useGuideActions } from '../useGuideActions';
import { useGuideT } from '../useT';
import { PlaceLink } from './PlaceLink';
import { SourceNote } from './SourceNote';
import { StatusLine } from './StatusLine';

export interface PlaceCardProps {
  place: GuidePlace;
  /** Da dove misurare: il centro (predefinito) o la casa, se si conosce il punto esatto. */
  origin?: GuideOrigin;
  now?: Date;
  /** false: niente «Bus e tram» (di norma compare solo se il luogo è a Palermo o nei dintorni serviti da AMAT). */
  transit?: boolean;
  /** Altre azioni del mondo, sulla stessa riga delle solite: `RoundAction` (per esempio i biglietti). */
  extraActions?: ReactNode;
  /** Altro contenuto del mondo sotto i dati (per esempio un menu o una nota). */
  children?: ReactNode;
  testID?: string;
}

export function PlaceCard({ place, origin = PALERMO_CENTER, now, transit = true, extraActions, children, testID }: PlaceCardProps) {
  const t = useGuideT('common');
  const { language } = useLanguage();
  const l = useGuideText();
  const { openMap, openLink, call } = useGuideActions();
  const distance = distanceLabel(place.coordinates, origin, language);

  return (
    <Card testID={testID} style={styles.card}>
      <View style={styles.heading}>
        <PlaceLink id={place.id} variant="cardTitle" header>
          {place.name}
        </PlaceLink>
        <AppText variant="small" color="ombra70">
          {place.zone}
        </AppText>
      </View>

      {place.hours ? <StatusLine hours={place.hours} now={now} testID={`${testID ?? 'place'}-status`} /> : null}
      {place.hoursNote ? (
        <AppText variant="small" color="ombra70">
          {l(place.hoursNote)}
        </AppText>
      ) : null}
      {distance ? (
        <View style={styles.row}>
          <Icon name="pin" size={18} />
          <AppText variant="small" color="ombra70" style={styles.grow}>
            {t(origin.kind === 'home' ? 'fromHome' : 'fromCenter', { distance })}
          </AppText>
        </View>
      ) : null}
      {place.price ? (
        <View style={styles.row}>
          <Icon name="price" size={18} />
          <AppText variant="small" style={styles.grow}>
            {l(place.price)}
          </AppText>
        </View>
      ) : null}
      {place.directions ? (
        <AppText variant="small" color="ombra70">
          {l(place.directions)}
        </AppText>
      ) : null}

      {children}

      <RoundActionRow testID={`${testID ?? 'place'}-actions`}>
        <RoundAction
          icon="directions"
          label={t('map')}
          hint={t('mapHint', { name: place.name })}
          onPress={() => openMap({ name: place.name, coordinates: place.coordinates, address: place.address })}
          testID={`${testID ?? 'place'}-map`}
        />
        {transit && isInAmatArea(place.coordinates) ? (
          <TransitButton round testID={`${testID ?? 'place'}-transit`} destination={{ name: place.name, lat: place.coordinates.lat, lng: place.coordinates.lng }} />
        ) : null}
        {place.officialUrl ? <RoundAction icon="globe" label={t('website')} hint={t('websiteHint')} onPress={() => openLink(place.officialUrl!)} testID={`${testID ?? 'place'}-website`} /> : null}
        {place.phone ? <RoundAction icon="phone" label={t('call')} hint={t('callHint')} onPress={() => call(place.phone!, place.name)} testID={`${testID ?? 'place'}-call`} /> : null}
        {extraActions}
      </RoundActionRow>

      <SourceNote source={place.source} verifiedAt={place.verifiedAt} />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  heading: { gap: 2 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  grow: { flex: 1 },
});
