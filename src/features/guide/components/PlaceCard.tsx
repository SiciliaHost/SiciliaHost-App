// La scheda di un luogo: nome, zona, aperto/chiuso adesso, distanza, prezzo, e le tre azioni
// (Mappe, Chiama, Sito ufficiale). Mostra solo ciò che la fonte dice: un campo assente non si
// disegna. Un solo registro (navigazione); nessun pulsante corallo (l'invito della schermata
// resta uno solo, scelto da chi compone il mondo).
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useLanguage } from '@/i18n';
import { TransitButton } from '@/features/transit';
import { spacing } from '@/theme';
import { AppText, Button, Card, Icon } from '@/ui';

import { distanceLabel, PALERMO_CENTER } from '../geo';
import { useGuideText } from '../localized';
import { isInAmatArea } from '../transitZone';
import type { GuideOrigin, GuidePlace } from '../model';
import { useGuideActions } from '../useGuideActions';
import { useGuideT } from '../useT';
import { SourceNote } from './SourceNote';
import { StatusLine } from './StatusLine';

export interface PlaceCardProps {
  place: GuidePlace;
  /** Da dove misurare: il centro (predefinito) o la casa, se si conosce il punto esatto. */
  origin?: GuideOrigin;
  now?: Date;
  /** false: niente «Bus e tram» (di norma compare solo se il luogo è a Palermo o nei dintorni serviti da AMAT). */
  transit?: boolean;
  /** Altro contenuto del mondo sotto i dati (per esempio un menu o una nota). */
  children?: ReactNode;
  testID?: string;
}

export function PlaceCard({ place, origin = PALERMO_CENTER, now, transit = true, children, testID }: PlaceCardProps) {
  const t = useGuideT('common');
  const { language } = useLanguage();
  const l = useGuideText();
  const { openMap, openLink, call } = useGuideActions();
  const distance = distanceLabel(place.coordinates, origin, language);

  return (
    <Card testID={testID} style={styles.card}>
      <View style={styles.heading}>
        <AppText variant="cardTitle" accessibilityRole="header">
          {place.name}
        </AppText>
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

      <View style={styles.actions}>
        <Button variant="secondary" label={t('map')} icon={<Icon name="pin" size={20} />} onPress={() => openMap({ name: place.name, coordinates: place.coordinates, address: place.address })} />
        {place.phone ? <Button variant="secondary" label={t('call')} icon={<Icon name="phone" size={20} />} onPress={() => call(place.phone!, place.name)} /> : null}
        {transit && isInAmatArea(place.coordinates) ? (
          <TransitButton testID={`${testID ?? 'place'}-transit`} destination={{ name: place.name, lat: place.coordinates.lat, lng: place.coordinates.lng }} />
        ) : null}
        {place.officialUrl ? <Button variant="link" label={t('website')} onPress={() => openLink(place.officialUrl!)} /> : null}
      </View>

      <SourceNote source={place.source} verifiedAt={place.verifiedAt} />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  heading: { gap: 2 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  grow: { flex: 1 },
  actions: { gap: spacing.sm },
});
