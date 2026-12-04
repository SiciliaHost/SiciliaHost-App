// Il contratto di `getNearbyDepartures` (callable del sito) e i tipi che ne derivano.

export interface LatLng {
  lat: number;
  lng: number;
}

export interface Destination extends LatLng {
  name: string;
}

export interface TransitStop extends LatLng {
  id: string;
  name: string;
  /** Metri a piedi dalla posizione di partenza (per `toStop`: dalla fermata alla destinazione). */
  walkMeters: number;
}

export interface TransitRoute {
  id: string;
  shortName: string;
  longName: string;
  type: 'bus' | 'tram' | 'train';
  /** Esadecimale del GTFS, con o senza «#»: si valida con `lineColor`. */
  color?: string;
}

export interface Departure {
  /** HH:MM, ora di Roma. Serve solo per mostrarlo: i calcoli usano `epochMs`. */
  time: string;
  epochMs: number;
  tripId: string;
  /** Solo con `realtime`: minuti di ritardo (negativi = in anticipo). */
  delayMin?: number;
  /** true: l'orario effettivo è noto (ritardo reale). Altrimenti l'orario è solo programmato. */
  realtime?: boolean;
  /** true: orario stimato dalla frequenza della linea (HERE senza tabella orari): si mostra «circa». */
  estimated?: boolean;
}

/** Un avviso dell'operatore (es. Trenitalia) che va mostrato per intero insieme al percorso. */
export interface OperatorNotice {
  text: string;
  /** Solo https. */
  href?: string;
}

export interface ArrivalStop extends TransitStop {
  /** HH:MM, ora di Roma. */
  arrival: string;
}

/** Da dove arriva l'opzione. Senza indicazione è AMAT. */
export type TransitSource = 'amat' | 'trenitalia' | 'here';

export interface DepartureOption {
  source: TransitSource;
  stop: TransitStop;
  route: TransitRoute;
  headsign: string;
  departures: Departure[];
  toStop?: ArrivalStop;
  /** [lat, lng] dalla fermata a `toStop`. */
  path: [number, number][];
  /** Avvisi dell'operatore da mostrare con il percorso (HERE li chiede). */
  attributions?: OperatorNotice[];
}

export interface FeedInfo {
  version: string;
  validFrom: string;
  validTo: string;
  expired: boolean;
  /** AAAA-MM-GG, data dell'ultimo aggiornamento del file. */
  publishedAt?: string;
  /** Più vecchio di due mesi di calendario (ora di Roma): gli orari non si mostrano. */
  stale: boolean;
}

export interface DeparturesResponse {
  feed: FeedInfo;
  /** Un feed per fonte; senza, vale `feed` per AMAT. */
  feeds?: { amat?: FeedInfo; trenitalia?: FeedInfo; here?: FeedInfo };
  options: DepartureOption[];
  /** Le fonti dei dati («AMAT Palermo / Comune di Palermo», …): va mostrata per intero. */
  attribution: string;
}

/** Da dove si parte: la posizione, o un'alternativa scelta dall'utente. */
export type OriginKind = 'gps' | 'center' | 'home' | 'picked';

export interface Origin {
  kind: OriginKind;
  /** Già arrotondata a 4 decimali. */
  point: LatLng;
}
