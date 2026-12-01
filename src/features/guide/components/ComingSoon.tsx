// Il segnaposto di un mondo non ancora fatto. La sessione che lo costruisce sostituisce il file
// `worlds/<mondo>/<Mondo>Screen.tsx` e questo componente non serve più a quel mondo.
import { useRouter } from 'expo-router';

import { AppText, Button } from '@/ui';

import { useGuideT } from '../useT';
import type { GuideWorldId } from '../worlds';
import { GuideSection, GuideWorld } from './GuideWorld';

export function ComingSoonWorld({ world }: { world: GuideWorldId }) {
  const router = useRouter();
  const t = useGuideT('common');
  return (
    <GuideWorld world={world} testID={`route:guida/${world}`}>
      <GuideSection title={t('comingTitle')}>
        <AppText color="ombra70">{t('comingBody')}</AppText>
        <Button variant="secondary" label={t('backToGuide')} onPress={() => router.replace('/guida')} />
      </GuideSection>
    </GuideWorld>
  );
}
