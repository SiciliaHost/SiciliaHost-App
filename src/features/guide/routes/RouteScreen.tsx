// La pagina di un percorso suggerito (`/guida/percorsi/<id>`).
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';

import { isInWalkArea } from '@/features/walk/engine';
import { StartWalkButton } from '@/features/walk/screen/StartWalkButton';
import { useWalkT } from '@/features/walk/screen/useWalkT';

import { useLanguage } from '@/i18n';
import { colors } from '@/theme';
import { Button, EmptyState } from '@/ui';

import { catalogPlace } from '../catalog/data';
import { GuideShell } from '../components/GuideShell';
import { pickText } from '../localized';
import { useGuideT } from '../useT';
import { useNow } from '../worlds/musei/useNow';

import { routeById } from './data';
import { planRoute } from './plan';
import { RouteView } from './RouteView';

export function RouteScreen({ id: fixedId, now: fixedNow }: { id?: string; now?: Date }) {
  const params = useLocalSearchParams<{ id?: string }>();
  const id = fixedId ?? (typeof params.id === 'string' ? params.id : undefined);
  const route = id ? routeById(id) : undefined;
  const t = useGuideT('routes');
  const router = useRouter();
  const w = useWalkT();
  const { language } = useLanguage();
  const now = useNow(60_000, fixedNow);
  const plan = useMemo(() => (route ? planRoute(route, catalogPlace) : null), [route]);

  if (!route || !plan) {
    return (
      <GuideShell testID="route:guida/percorsi/[id]" sourcesNote={false}>
        <EmptyState title={t('notFound')} body={t('notFoundBody')} actionLabel={t('backToRoutes')} onAction={() => router.replace('/guida/percorsi')} />
      </GuideShell>
    );
  }
  return (
    <GuideShell testID="route:guida/percorsi/[id]" title={pickText(route.title, language)} lead={pickText(route.lead, language)} art="gite" accent={colors.soleScuro}>
      {/* Il percorso comincia dove si è: la prima tappa è la prima del tour. */}
      {plan.stops[0] && isInWalkArea(plan.stops[0].place.coordinates) ? (
        <StartWalkButton
          kind="tour"
          variant="primary"
          stops={plan.stops.map(({ place }) => ({ id: place.id, name: place.name, ...place.coordinates }))}
          label={w('start.tour')}
          offerTransit
          testID="route-walk"
        />
      ) : null}
      <RouteView plan={plan} now={now} />
      <Button variant="secondary" label={t('menu.dayAction')} onPress={() => router.push('/guida/giornata')} testID="route-day-link" />
    </GuideShell>
  );
}
