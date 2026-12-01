// Mondo «spiagge»: filtri rapidi (fondo, mezzi, riserva), una scheda per spiaggia con «Come
// arrivare» e i link ufficiali. La scheda può aprirsi da una gita (`?id=<spiaggia>`).
import { useLocalSearchParams } from 'expo-router';

import { GuideSection, GuideWorld } from '../../components/GuideWorld';
import { useGuideT } from '../../useT';

import { BeachesBody } from './ui/BeachesBody';

export function SpiaggeScreen() {
  const t = useGuideT('worlds.spiagge');
  const { id } = useLocalSearchParams<{ id?: string }>();
  return (
    <GuideWorld world="spiagge" testID="route:guida/spiagge">
      <GuideSection title={t('section.title')} description={t('section.description')}>
        <BeachesBody openId={typeof id === 'string' ? id : undefined} />
      </GuideSection>
    </GuideWorld>
  );
}
