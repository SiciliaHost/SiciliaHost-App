// `/guida`: i sei pulsanti a tutta pagina (anche per i link profondi e per «vedi tutta la Guida»).
import { AppText, Header, Screen } from '@/ui';

import { useGuideT } from '../useT';
import { GuideTiles } from './GuideTiles';

export function GuideIndexScreen() {
  const t = useGuideT();
  return (
    <Screen testID="route:guida/index" scroll header={<Header title={t('title')} />}>
      <AppText color="ombra70">{t('intro')}</AppText>
      <GuideTiles />
    </Screen>
  );
}
