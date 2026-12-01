import type { LatLng, Sourced } from '../../model';

import type { Schedule } from './schedule';

export const MUSEUM_CATEGORIES = ['church', 'museum', 'palace', 'site'] as const;
export type MuseumCategory = (typeof MUSEUM_CATEGORIES)[number];

/** Prezzi in euro, solo se la fonte li dà. `none`: la fonte non dice nulla (si rimanda al sito). */
export type Price =
  | { kind: 'none' }
  | { kind: 'free' }
  | { kind: 'paid'; fullEur: number; /** Il secondo prezzo della fonte (es. con spettacolo, martedì e mercoledì). */ altEur?: number }
  | { kind: 'range'; fromEur: number; toEur: number };

/** Una parte del luogo con orari e prezzo propri (la Cattedrale e la sua area monumentale, il Duomo di Monreale e il chiostro). */
export interface MuseumArea {
  id: string;
  /** Nome proprio della parte. */
  name: string;
  schedule: Schedule;
  price: Price;
  ticketUrl?: string;
}

export interface MuseumPlace extends Sourced {
  id: string;
  /** Nome proprio: non si traduce. */
  name: string;
  /** Etichetta corta per la pillola della mappa. */
  short: string;
  zone: string;
  coordinates: LatLng;
  /** Da dove vengono le coordinate (voce di Wikidata, proprietà P625). */
  coordinatesSource: string;
  address: string;
  category: MuseumCategory;
  /** Componente di «Palermo arabo-normanna e le cattedrali di Cefalù e Monreale» (UNESCO, n. 1487). */
  unesco: boolean;
  schedule: Schedule;
  price: Price;
  /** Il testo `places.<id>.priceNote` esiste e va mostrato sotto il prezzo. */
  priceNote?: boolean;
  /** Il testo `places.<id>.hoursNote` esiste (eccezioni, avvisi). */
  hoursNote?: boolean;
  areas?: MuseumArea[];
  phone?: string;
  officialUrl?: string;
  /** Biglietteria ufficiale (o quella indicata dal Comune). */
  ticketUrl?: string;
  /** Altre fonti consultate (pagine ufficiali del luogo). */
  moreSources?: Sourced[];
}

export interface Itinerary {
  id: string;
  /** Tappe nell'ordine di visita (id di `MuseumPlace`). */
  stops: string[];
}
