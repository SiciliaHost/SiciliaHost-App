// La scheda di una spiaggia o di una meta di gita: gli stessi dati delle carte dei due mondi, tutti
// aperti. Cefalù e lo Zingaro sono l'una e l'altra: una scheda sola, con un solo riassunto (quello della
// gita, più completo), un solo «Come arrivare» e nessun dato ripetuto.
import type { ReactNode } from 'react';

import { AppText } from '@/ui';

import { PlaceCard } from '../components/PlaceCard';
import { useGuideT } from '../useT';
import type { Trip } from '../worlds/gite/data';
import { TripBeachLink, TripFacts, TripItineraries, TripSee } from '../worlds/gite/ui/TripCard';
import type { Beach } from '../worlds/spiagge/data';
import { listBeaches, NO_FILTERS } from '../worlds/spiagge/logic';
import { BeachFacts, ZingaroFacts } from '../worlds/spiagge/ui/BeachCard';
import { HowToGet } from '../worlds/spiagge/ui/kit';

export interface WorldPlaceCardProps {
  beach?: Beach;
  trip?: Trip;
  now: Date;
  /** Etichette e descrizione del catalogo, sopra i dati dei mondi. */
  children?: ReactNode;
  /** La descrizione c'è già in `children`: non si ripete il riassunto dei mondi. */
  described: boolean;
}

export function WorldPlaceCard({ beach, trip, now, children, described }: WorldPlaceCardProps) {
  const b = useGuideT('worlds.spiagge');
  const g = useGuideT('worlds.gite');
  const world = beach ?? trip;
  if (!world) return null;
  const view = beach ? listBeaches(NO_FILTERS, [beach])[0] : undefined;
  const links = [...(beach?.links ?? []), ...(trip?.links ?? [])].filter((link) => link.url !== world.officialUrl);
  const sources = [
    ...(beach ? [...beach.sources, beach.coordSource, ...(beach.ground ? [beach.ground.source] : [])] : []),
    ...(trip ? [...trip.sources, trip.coordSource] : []),
  ];

  return (
    <PlaceCard place={world} now={now} testID="place-card">
      {children}
      {!described && trip ? <AppText>{g(`places.${trip.id}.summary`)}</AppText> : null}
      {!described && beach && !trip ? <AppText>{b(`places.${beach.id}.summary`)}</AppText> : null}
      {trip ? <TripFacts trip={trip} /> : null}
      {beach && view ? <BeachFacts beach={beach} fullDay={view.fullDay} hideRoad={Boolean(trip?.roadKm)} /> : null}
      {beach?.id === 'zingaro' ? <ZingaroFacts /> : null}
      {trip ? <TripSee trip={trip} hideTimings={beach?.id === 'zingaro'} /> : null}
      <HowToGet
        t={beach ? b : g}
        placeId={world.id}
        transit={beach?.transit.length ? beach.transit : (trip?.transit ?? [])}
        links={links}
        fullDayKm={view?.fullDay ? view.straightKm : undefined}
        sources={sources}
      />
      {trip ? <TripBeachLink trip={trip} /> : null}
      {trip ? <TripItineraries tripId={trip.id} /> : null}
    </PlaceCard>
  );
}
