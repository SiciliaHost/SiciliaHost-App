// Mondo «gite»: cosa vedere, come arrivare e giornate già pensate per le gite da Palermo.
import { useRouter } from 'expo-router';

import { GuideSection, GuideWorld } from '../../components/GuideWorld';
import { useGuideT } from '../../useT';

import { TripsBody } from './ui/TripsBody';

export function GiteScreen() {
  const t = useGuideT('worlds.gite');
  const router = useRouter();
  return (
    <GuideWorld world="gite" testID="route:guida/gite">
      <GuideSection title={t('section.title')} description={t('section.description')}>
        <TripsBody onOpenBeach={(id) => router.push({ pathname: '/guida/spiagge', params: { id } } as never)} />
      </GuideSection>
    </GuideWorld>
  );
}
