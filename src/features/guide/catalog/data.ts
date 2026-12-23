// Il catalogo come lo usa l'app. Il JSON generato (`tools/guide-catalog/build.mjs`: coordinate di
// Wikidata, foto di Commons con licenza verificata, testi in quattro lingue) è completato qui con i
// dati pratici dei mondi che li hanno già: orari e prezzi dei musei, orari dei mercati, punto delle
// spiagge. Così un dato ha una sola casa e la scheda del luogo non può contraddire il mondo.
import { BEACHES } from '../worlds/spiagge/data';
import { MARKET_BY_ID } from '../worlds/cibo/data';
import { MUSEUM_BY_ID } from '../worlds/musei/data';

import raw from './catalog.generated.json';
import rawOutside from './outside.generated.json';
import type { CatalogPlace, PlacePhoto } from './types';

type RawPlace = Omit<CatalogPlace, 'source' | 'verifiedAt' | 'gallery'> & { checkedAt: string; gallery?: PlacePhoto[] };

function adapt(place: RawPlace): CatalogPlace {
  const { checkedAt, ...rest } = place;
  const base: CatalogPlace = { ...rest, gallery: place.gallery ?? [], source: place.officialUrl ?? place.wikipedia, verifiedAt: checkedAt };
  if (place.ref === 'musei') {
    const museum = MUSEUM_BY_ID[place.id];
    if (!museum) throw new Error(`catalogo: luogo «${place.id}» assente nei musei`);
    return {
      ...base,
      coordinates: museum.coordinates,
      coordinatesSource: museum.coordinatesSource,
      address: museum.address,
      schedule: museum.schedule,
      officialUrl: museum.officialUrl ?? base.officialUrl,
      source: museum.source,
      verifiedAt: museum.verifiedAt,
    };
  }
  if (place.ref === 'cibo') {
    const market = MARKET_BY_ID[place.id];
    if (!market) throw new Error(`catalogo: luogo «${place.id}» assente tra i mercati`);
    return { ...base, coordinates: market.coordinates, coordinatesSource: market.coordinatesSource, hours: market.hours.fixed, source: market.source, verifiedAt: market.verifiedAt };
  }
  if (place.ref === 'spiagge') {
    const beach = BEACHES.find((b) => b.id === place.id);
    if (!beach) throw new Error(`catalogo: luogo «${place.id}» assente tra le spiagge`);
    return { ...base, coordinates: beach.coordinates, coordinatesSource: beach.coordSource.url, source: beach.source, verifiedAt: beach.verifiedAt };
  }
  return base;
}

/** I luoghi di Palermo: elenco, percorsi e «La tua giornata» usano solo questi. */
export const CATALOG: readonly CatalogPlace[] = (raw as unknown as RawPlace[]).map(adapt);
/** Spiagge e mete delle gite: hanno una scheda, ma non entrano nel catalogo della città né nei percorsi. */
export const OUTSIDE_PLACES: readonly CatalogPlace[] = (rawOutside as unknown as RawPlace[]).map(adapt);
export const ALL_PLACES: readonly CatalogPlace[] = [...CATALOG, ...OUTSIDE_PLACES];
export const CATALOG_BY_ID: Readonly<Record<string, CatalogPlace>> = Object.fromEntries(ALL_PLACES.map((place) => [place.id, place]));
export const catalogPlace = (id: string): CatalogPlace | undefined => CATALOG_BY_ID[id];

/** La rotta di una scheda luogo. */
export const placeHref = (id: string) => ({ pathname: '/guida/luogo/[id]', params: { id } }) as const;
