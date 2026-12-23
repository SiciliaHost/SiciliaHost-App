// La scheda «Palermo»: la Guida di Palermo con i sei pulsanti a tutta pagina. Sta nella barra, quindi
// senza intestazione (il titolo è nella pagina); `/guida` e `siciliahost://guida` aprono questa scheda,
// i sei mondi restano `/guida/<mondo>`. In cima «Intorno a me»; sotto, le porte al catalogo, ai percorsi e a «La tua giornata».
import { AppText, Screen, TAB_EDGES } from '@/ui';

import { AroundDoor } from '../around/AroundDoor';
import { useGuideT } from '../useT';
import { GuideShortcuts } from './GuideShortcuts';
import { GuideTiles } from './GuideTiles';

export function GuideTabScreen() {
  const t = useGuideT();
  return (
    <Screen testID="route:(tabs)/guida" edges={TAB_EDGES} scroll>
      <AppText variant="title" accessibilityRole="header">
        {t('title')}
      </AppText>
      <AppText color="ombra70">{t('intro')}</AppText>
      <AroundDoor />
      <GuideTiles />
      <GuideShortcuts />
    </Screen>
  );
}
