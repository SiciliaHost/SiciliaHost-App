// Guida di Palermo — Spiagge. La logica sta in src/features/guide/spiagge/.
import { useLocalSearchParams } from 'expo-router';
import { useTranslations } from 'use-intl';

import { BeachesBody } from '@/features/guide/spiagge/ui';
import { Header, Screen } from '@/ui';

export default function SpiaggeScreen() {
  const t = useTranslations('app.guideSpiagge' as never) as unknown as (key: string) => string;
  const { id } = useLocalSearchParams<{ id?: string }>();
  return (
    <Screen testID="route:guida/spiagge" scroll header={<Header title={t('title')} />}>
      <BeachesBody openId={typeof id === 'string' ? id : undefined} />
    </Screen>
  );
}
