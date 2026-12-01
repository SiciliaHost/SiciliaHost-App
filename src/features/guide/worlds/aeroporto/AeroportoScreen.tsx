// «Dall'aeroporto»: Falcone-Borsellino ↔ centro. Confronto rapido dei modi (tempo, prezzo,
// frequenza) dalle fonti ufficiali, la navetta SiciliaHost con il calcolo a seconda dell'orario,
// i link per i biglietti. Niente «prossima partenza»: gli orari ufficiali di bus e treno non sono
// leggibili in modo affidabile (PDF e immagini), e inventarli sarebbe peggio che rimandare al sito.
import { useRouter } from 'expo-router';

import { GuideSection, GuideWorld } from '../../components/GuideWorld';
import { useGuideActions } from '../../useGuideActions';
import { AIRPORT_PMO } from '../../transitZone';
import { useGuideT, useSiteT } from '../../useT';
import { TransitButton } from '@/features/transit';
import { Button } from '@/ui';

import { AIRPORT_OPTIONS } from './data';
import { OptionCard } from './OptionCard';
import { ShuttleSection } from './ShuttleSection';

export function AeroportoScreen() {
  const a = useGuideT('worlds.aeroporto');
  const router = useRouter();
  const { openTransit } = useGuideActions();
  const site = useSiteT('shuttle');
  return (
    <GuideWorld world="aeroporto" testID="route:guida/aeroporto">
      <GuideSection title={a('compare.title')} description={a('compare.note')} testID="airport-compare">
        {AIRPORT_OPTIONS.map((option) => (
          <OptionCard key={option.id} option={option} />
        ))}
        <TransitButton testID="airport-amat" destination={{ name: site('airport.PMO'), ...AIRPORT_PMO }} />
        <Button testID="airport-transit" variant="secondary" label={a('transit')} accessibilityHint={a('transitHint')} onPress={() => openTransit({ name: a('transitTo') })} />
        <Button variant="secondary" label={a('ztlLink')} onPress={() => router.push('/guida/numeri')} />
      </GuideSection>
      <GuideSection title={a('shuttle.title')} description={a('shuttle.note')}>
        <ShuttleSection />
      </GuideSection>
    </GuideWorld>
  );
}
