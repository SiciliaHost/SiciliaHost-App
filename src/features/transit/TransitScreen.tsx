// La schermata /guida/partenze. Parametri: `name`, `lat`, `lng` (la meta); facoltativi
// `fromName`, `fromLat`, `fromLng` (la casa, se chi apre la schermata ne conosce il punto esatto).
import { useLocalSearchParams } from 'expo-router';

import { EmptyState, Header, Screen } from '@/ui';

import { parseRouteParams } from './logic';
import { NextDepartures } from './NextDepartures';
import { useTransitT } from './useT';

export function TransitScreen() {
  const t = useTransitT();
  const params = useLocalSearchParams();
  const { destination, home } = parseRouteParams(params);

  return (
    <Screen testID="route:guida/partenze" scroll header={<Header title={t('title')} />}>
      {destination ? (
        <NextDepartures destination={destination} home={home} />
      ) : (
        <EmptyState title={t('missing.title')} body={t('missing.body')} />
      )}
    </Screen>
  );
}
