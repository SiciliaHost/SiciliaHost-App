// Fonti e tipi comuni ai dati di «Spiagge» e «Gite in un giorno» (Guida di Palermo).
//
// Regola del titolare: nessun orario, prezzo o linea inventati. Ogni dato ha una fonte con la data
// in cui è stato letto; ciò che le fonti ufficiali non dicono (orari dei bus, prezzi dei musei) non
// compare: l'interfaccia rimanda al sito ufficiale. Quando la base della guida (`GuidePlace`) sarà
// in main, questi tipi si adattano lì: i nomi dei campi sono già quelli della specifica
// («source», «verifiedAt»).

/** Data (AAAA-MM-GG) in cui i dati di questa cartella sono stati controllati sulle fonti. */
export const VERIFIED_AT = '2026-12-01';

export type SourceKind =
  /** Sito del gestore o dell'ente (riserva, funivia, Trenitalia, AMAT, Regione). */
  | 'official'
  /** Enciclopedia: serve per distanze, coordinate e descrizioni; mai per orari e prezzi. */
  | 'reference'
  /** Elenco di un aggregatore di viaggi: solo per dire che un servizio esiste, mai per durate. */
  | 'aggregator';

export interface SourceRef {
  url: string;
  kind: SourceKind;
  /** AAAA-MM-GG. */
  verifiedAt: string;
}

export interface Coord {
  lat: number;
  lng: number;
}

/**
 * Un link dove l'ospite controlla orari e prezzi aggiornati. Etichetta: chiave `links.<label>`.
 * `site` solo per il sito del gestore del luogo; la scheda di un portale (italia.it) è `portal`.
 */
export interface OfficialLink {
  url: string;
  label: 'site' | 'portal' | 'timetable' | 'tickets' | 'howToGet' | 'serviceNotice';
}

export type TransitMode = 'train' | 'bus' | 'cableCar';

/**
 * Un modo di arrivare coi mezzi pubblici. `lines` sono i numeri citati dalle fonti; la durata e gli
 * orari **non** ci sono: stanno sul sito indicato in `check`.
 */
export interface TransitOption {
  mode: TransitMode;
  /** Numeri di linea (es. «806»). Vuoto se la fonte nomina solo il mezzo. */
  lines: string[];
  /** Nome dell'azienda quando la fonte lo dice (es. «AMAT», «AST», «Trenitalia»). */
  operator: string;
  /** Dove si controllano orari e avvisi. */
  check: OfficialLink;
  /** Chiave testi `transit.<note>` con un avvertimento (es. servizio sospeso più volte). */
  note?: 'check389' | 'cableCarSeasonal' | 'regionalOnly' | 'coastLine' | 'busOperators' | 'regionBusTables';
  sources: SourceRef[];
}

export const ref = (url: string, kind: SourceKind): SourceRef => ({ url, kind, verifiedAt: VERIFIED_AT });

/** Pagine usate in più punti. */
export const URLS = {
  trenitalia: 'https://www.trenitalia.com/it/regionale/sicilia.html',
  amatRoutes: 'https://www.amat.pa.it/percorsi-e-orari/',
  amatNews: 'https://www.amat.pa.it/category/autobus/',
  rfiCefalu: 'https://www.rfi.it/it/news-e-media/infomobilita/avvisi/2026/11/16/linea-palermo-c-le---cefalu.html',
  regioneBus:
    'https://www.regione.sicilia.it/istituzioni/regione/strutture-regionali/assessorato-infrastrutture-mobilita/dipartimento-infrastrutture-mobilita-trasporti/mobilita-e-trasporti/trasporto-persone-gomma',
  regione389:
    'https://www.regione.sicilia.it/la-regione-informa/mobilita-regione-autorizza-prolungamento-linea-389-amat-monreale',
  zingaro: 'https://www.riservazingaro.it/',
  zingaroHowTo: 'https://www.riservazingaro.it/come-raggiungerci/',
  zingaroTrails: 'https://www.riservazingaro.it/gli-itinerari/',
  funivia: 'https://www.funiviaerice.it/',
  funiviaOrari: 'https://www.funiviaerice.it/it/page/orari',
  funiviaTariffe: 'https://www.funiviaerice.it/it/page/tariffe',
  wiki: (title: string) => `https://it.wikipedia.org/wiki/${title}`,
} as const;
