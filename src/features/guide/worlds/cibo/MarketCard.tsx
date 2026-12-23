// La scheda di un mercato storico. «Aperto ora» solo dove il Comune scrive un orario (Ballarò, da
// lunedì a sabato); per gli altri si dice «di solito animato…» e che gli orari non sono ufficiali.
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';
import { AppText } from '@/ui';

import { closedLabel } from '../../components/StatusLine';
import { PlaceCard } from '../../components/PlaceCard';
import type { GuidePlace } from '../../model';
import { useGuideT, type GuideTranslate } from '../../useT';
import { StatusRow, type StatusTone } from '../musei/status';

import { DISH_BY_ID } from './data';
import { DishLink } from './DishLink';
import { marketStatus, type MarketStatus } from './logic';
import type { Market } from './types';

export function toGuidePlace(market: Market): GuidePlace {
  return {
    id: market.id,
    name: market.name,
    zone: market.area,
    coordinates: market.coordinates,
    source: market.source,
    verifiedAt: market.verifiedAt,
  };
}

export function describeMarketStatus(status: MarketStatus, c: GuideTranslate, a: GuideTranslate): { text: string; tone: StatusTone; official: boolean } {
  switch (status.state) {
    case 'open':
      return { text: c('openUntil', { time: status.until }), tone: 'open', official: true };
    case 'closed':
      return { text: closedLabel(status.next as never, c), tone: 'closed', official: true };
    case 'holiday':
      return { text: a('markets.status.holiday'), tone: 'warn', official: true };
    case 'usually':
      return { text: status.parts.includes('afternoon') ? a('markets.status.usuallyMorningAfternoon') : a('markets.status.usuallyMorning'), tone: 'closed', official: false };
  }
}

export function MarketCard({ market, now }: { market: Market; now: Date }) {
  const c = useGuideT('common');
  const a = useGuideT('worlds.cibo');
  const status = describeMarketStatus(marketStatus(market, now), c, a);
  const dishes = market.dishes.map((id) => DISH_BY_ID[id].name).join(', ');
  const testID = `market:${market.id}`;

  return (
    <PlaceCard place={toGuidePlace(market)} now={now} testID={testID}>
      <AppText variant="small">{a(`markets.about.${market.id}`)}</AppText>
      <StatusRow text={status.text} tone={status.tone} testID={`${testID}-status`} />
      {status.official ? null : (
        <AppText variant="caption" color="ombra45" style={styles.note}>
          {a('markets.status.unofficial')}
        </AppText>
      )}
      {dishes ? (
        <AppText variant="small" color="ombra70" testID={`${testID}-dishes`}>
          {a('markets.findHere', { dishes })}
        </AppText>
      ) : null}
      {dishes ? (
        <View style={styles.links}>
          {market.dishes.map((id) => (
            <DishLink key={id} id={id} variant="small" testID={`${testID}-dish:${id}`} />
          ))}
        </View>
      ) : null}
    </PlaceCard>
  );
}

const styles = StyleSheet.create({
  note: { marginTop: -spacing.xs },
  links: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.lg },
});
