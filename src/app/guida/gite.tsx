// Guida di Palermo — Gite in un giorno. La logica sta in src/features/guide/gite/.
import { useRouter } from 'expo-router';
import { useTranslations } from 'use-intl';

import { TripsBody } from '@/features/guide/gite/ui';
import { Header, Screen } from '@/ui';

export default function GiteScreen() {
  const t = useTranslations('app.guideGite' as never) as unknown as (key: string) => string;
  const router = useRouter();
  return (
    <Screen testID="route:guida/gite" scroll header={<Header title={t('title')} />}>
      <TripsBody onOpenBeach={(id) => router.push({ pathname: '/guida/spiagge', params: { id } } as never)} />
    </Screen>
  );
}
