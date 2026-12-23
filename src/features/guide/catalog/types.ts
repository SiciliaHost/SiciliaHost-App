// Il catalogo dei luoghi di Palermo: un modello solo per monumenti, chiese, palazzi, musei, mercati,
// cibo di strada, quartieri, giardini e luoghi notevoli. Dati pratici (orari, prezzi) restano nei
// mondi che già li hanno (musei, cibo, spiagge): qui c'è un rimando (`ref`), mai una copia.
import type { GuideText, LatLng, Sourced, WeeklyHours } from '../model';
import type { Schedule } from '../worlds/musei/schedule';

export const CATALOG_CATEGORIES = ['monument', 'church', 'palace', 'museum', 'market', 'food', 'district', 'garden', 'landmark', 'beach', 'town', 'nature'] as const;
export type CatalogCategory = (typeof CATALOG_CATEGORIES)[number];

/** Etichette di tema e di stile: servono a filtri, percorsi e al wizard «La tua giornata». */
export const CATALOG_TAGS = [
  'arabNorman', 'baroque', 'liberty', 'gothic', 'unesco', 'mosaics', 'oratory', 'stucco', 'macabre', 'archaeology', 'art', 'history', 'science', 'puppets',
  'streetfood', 'market', 'sea', 'seafront', 'panorama', 'nature', 'garden', 'shade', 'center', 'kids', 'evening', 'morning',
] as const;
export type CatalogTag = (typeof CATALOG_TAGS)[number];

/** Licenze accettate per le foto: pubblico dominio, CC0, CC BY, CC BY-SA. Mai NC né ND. */
export const PHOTO_LICENSE_KINDS = ['pd', 'cc0', 'by', 'by-sa'] as const;
export type PhotoLicenseKind = (typeof PHOTO_LICENSE_KINDS)[number];

/** Una foto di Wikimedia Commons con licenza verificata con l'API di Commons (`checkedAt`). */
export interface PlacePhoto {
  /** Nome del file su Commons, senza «File:». */
  file: string;
  /** Miniatura piccola (500 px) per le schede e versione da 960 px per la pagina del luogo. */
  thumbUrl: string;
  url: string;
  width: number;
  height: number;
  author: string;
  /** Nome breve della licenza come la dà Commons («CC BY-SA 4.0»). */
  license: string;
  licenseKind: PhotoLicenseKind;
  licenseUrl: string;
  /** Pagina del file su Commons. */
  sourceUrl: string;
  checkedAt: string;
}

/** Dove sono i dati pratici (orari, prezzi, indicazioni) già scritti da un mondo della Guida. */
export type CatalogRef = 'musei' | 'cibo' | 'spiagge';

export interface CatalogPlace extends Sourced {
  id: string;
  /** Nome proprio: non si traduce. */
  name: string;
  category: CatalogCategory;
  /** Quartiere o località. */
  zone: string;
  coordinates: LatLng;
  /** Da dove vengono le coordinate (voce di Wikidata, proprietà P625). */
  coordinatesSource: string;
  tags: CatalogTag[];
  /** Quanto ci si ferma, in minuti: una stima nostra per i percorsi, non un dato della fonte. */
  visitMinutes: number;
  summary: GuideText;
  /** La foto di copertina. */
  photo: PlacePhoto | null;
  /** Le altre foto della galleria (senza la copertina), stessa verifica delle licenze. */
  gallery: PlacePhoto[];
  /** Voce di Wikipedia (italiano) e di Wikidata. */
  wikipedia: string;
  wikidata: string;
  /** Orari solo se verificati (WeeklyHours semplici; i musei hanno `Schedule` più ricco, vedi `ref`). */
  hours?: WeeklyHours;
  schedule?: Schedule;
  ref?: CatalogRef;
  /** Sito ufficiale (da Wikidata, https), se esiste. */
  officialUrl?: string;
  address?: string;
}
