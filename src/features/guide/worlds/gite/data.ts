// Gite in un giorno da Palermo. Fatti e fonti qui; prosa in guide-gite.<lingua>.json
// (`places.<id>` e `itineraries.<id>`).
//
// «Quanto tempo serve» è un CONSIGLIO nostro (mezza giornata / giornata intera), non un dato di una
// fonte: per questo ha `basis: 'consiglio'` e l'interfaccia lo presenta come tale. Durate e orari
// dei mezzi non ci sono (nessuna fonte ufficiale leggibile li pubblica): l'ospite apre il link.
import { everyDay } from '../../hours';
import type { GuidePlace } from '../../model';
import { ref, URLS, VERIFIED_AT, type OfficialLink, type SourceRef, type TransitOption } from '../spiagge/sources';

export const TRIP_IDS = ['monreale', 'bagheria', 'cefalu', 'corleone', 'erice', 'segesta', 'trapani-saline', 'zingaro'] as const;
export type TripId = (typeof TRIP_IDS)[number];

export type TripTheme = 'storia' | 'mare' | 'natura' | 'ville' | 'borghi' | 'archeologia';

export interface TripTiming {
  /** Chiave testi `timings.<key>`. */
  key: 'cableCar' | 'trailCoastal' | 'trailMidCoast' | 'trailHigh';
  minutes: number;
  source: SourceRef;
}

export interface Trip extends GuidePlace {
  id: TripId;
  coordSource: SourceRef;
  /** true: punto scritto a mano; il test ne controlla la plausibilità. */
  coordManual?: true;
  /** Consiglio editoriale: mezza giornata o giornata intera. */
  commitment: { value: 'half' | 'full'; basis: 'consiglio' };
  themes: readonly TripTheme[];
  /** Cose da vedere: chiavi `places.<id>.see.<chiave>` nei testi. Solo ciò che le fonti nominano. */
  see: readonly string[];
  /** Distanza su strada da Palermo, solo se una fonte la scrive. */
  roadKm?: { km: number; source: SourceRef };
  /** Durate che una fonte ufficiale scrive (non dei mezzi di linea). */
  timings: readonly TripTiming[];
  transit: readonly TransitOption[];
  links: readonly OfficialLink[];
  /** Una spiaggia della sezione Spiagge che sta sul posto o vicino. */
  beachId?: string;
  sources: readonly SourceRef[];
}

const wiki = (title: string) => ref(URLS.wiki(title), 'reference');
const italia = (path: string) => ref(`https://www.italia.it/it/${path}`, 'official');

export const TRIPS: readonly Trip[] = [
  {
    id: 'monreale',
    name: 'Monreale',
    zone: 'Monreale',
    source: 'https://it.wikipedia.org/wiki/Monreale',
    verifiedAt: VERIFIED_AT,
    coordinates: { lat: 38.0817, lng: 13.2889 },
    coordSource: wiki('Monreale'),
    commitment: { value: 'half', basis: 'consiglio' },
    themes: ['storia'],
    see: ['duomo', 'chiostro'],
    timings: [],
    transit: [
      {
        mode: 'bus',
        lines: ['389'],
        operator: 'AMAT',
        check: { url: URLS.amatRoutes, label: 'timetable' },
        note: 'check389',
        sources: [ref(URLS.regione389, 'official'), wiki('Monreale')],
      },
    ],
    links: [
      { url: URLS.amatRoutes, label: 'timetable' },
      { url: URLS.regione389, label: 'serviceNotice' },
    ],
    sources: [wiki('Monreale')],
  },
  {
    id: 'bagheria',
    name: 'Bagheria',
    zone: 'Bagheria',
    source: 'https://it.wikipedia.org/wiki/Bagheria',
    verifiedAt: VERIFIED_AT,
    coordinates: { lat: 38.0833, lng: 13.5 },
    coordSource: wiki('Bagheria'),
    commitment: { value: 'half', basis: 'consiglio' },
    themes: ['ville', 'storia'],
    see: ['ville', 'villaPalagonia', 'villaCattolica'],
    timings: [],
    transit: [
      {
        mode: 'train',
        lines: [],
        operator: 'Trenitalia',
        check: { url: URLS.trenitalia, label: 'timetable' },
        sources: [wiki('Bagheria')],
      },
    ],
    links: [{ url: URLS.trenitalia, label: 'timetable' }],
    beachId: 'capo-zafferano',
    sources: [wiki('Bagheria')],
  },
  {
    id: 'cefalu',
    name: 'Cefalù',
    zone: 'Cefalù',
    source: 'https://it.wikipedia.org/wiki/Cefal%C3%B9',
    verifiedAt: VERIFIED_AT,
    coordinates: { lat: 38.0394, lng: 14.0219 },
    coordSource: wiki('Cefal%C3%B9'),
    commitment: { value: 'full', basis: 'consiglio' },
    themes: ['storia', 'mare', 'borghi'],
    see: ['duomo', 'rocca', 'spiaggia'],
    roadKm: { km: 70, source: wiki('Cefal%C3%B9') },
    timings: [],
    transit: [
      {
        mode: 'train',
        lines: [],
        operator: 'Trenitalia',
        check: { url: URLS.trenitalia, label: 'timetable' },
        note: 'regionalOnly',
        sources: [ref(URLS.trenitalia, 'official'), wiki('Cefal%C3%B9')],
      },
    ],
    links: [
      { url: URLS.trenitalia, label: 'timetable' },
      { url: URLS.rfiCefalu, label: 'serviceNotice' },
      { url: 'https://www.italia.it/it/sicilia/palermo/duomo-di-cefalu', label: 'portal' },
    ],
    beachId: 'cefalu',
    sources: [wiki('Cefal%C3%B9')],
  },
  {
    id: 'corleone',
    name: 'Corleone',
    zone: 'Corleone',
    source: 'https://it.wikipedia.org/wiki/Corleone',
    verifiedAt: VERIFIED_AT,
    coordinates: { lat: 37.8167, lng: 13.3 },
    coordSource: wiki('Corleone'),
    commitment: { value: 'full', basis: 'consiglio' },
    themes: ['borghi', 'natura'],
    see: ['goleDelDrago', 'cascata'],
    timings: [],
    transit: [
      {
        mode: 'bus',
        lines: [],
        operator: 'AST',
        check: { url: URLS.regioneBus, label: 'timetable' },
        note: 'regionBusTables',
        sources: [ref('https://www.rome2rio.com/s/Palermo-Terminal-Bus/Corleone', 'aggregator')],
      },
    ],
    links: [{ url: URLS.regioneBus, label: 'timetable' }],
    sources: [wiki('Corleone')],
  },
  {
    id: 'erice',
    name: 'Erice',
    zone: 'Erice e Trapani',
    source: 'https://www.funiviaerice.it/',
    verifiedAt: VERIFIED_AT,
    coordinates: { lat: 38.0375, lng: 12.5875 },
    coordSource: wiki('Erice'),
    commitment: { value: 'full', basis: 'consiglio' },
    themes: ['borghi', 'storia'],
    see: ['mura', 'castello', 'funivia'],
    timings: [{ key: 'cableCar', minutes: 10, source: ref(URLS.funivia, 'official') }],
    transit: [
      {
        mode: 'cableCar',
        lines: [],
        operator: 'Funivia Trapani–Erice',
        check: { url: URLS.funiviaOrari, label: 'timetable' },
        note: 'cableCarSeasonal',
        sources: [ref(URLS.funivia, 'official')],
      },
    ],
    links: [
      { url: URLS.funiviaOrari, label: 'timetable' },
      { url: URLS.funiviaTariffe, label: 'tickets' },
    ],
    sources: [wiki('Erice'), ref(URLS.funivia, 'official')],
  },
  {
    id: 'segesta',
    name: 'Segesta',
    zone: 'Calatafimi-Segesta',
    source: 'https://it.wikipedia.org/wiki/Segesta',
    verifiedAt: VERIFIED_AT,
    coordinates: { lat: 37.9414, lng: 12.8325 },
    coordSource: wiki('Segesta'),
    commitment: { value: 'half', basis: 'consiglio' },
    themes: ['archeologia', 'storia'],
    see: ['tempio', 'teatro'],
    timings: [],
    transit: [],
    links: [{ url: 'https://www.italia.it/it/sicilia/calatafimi/luoghi-della-cultura/parco-archeologico-di-segesta', label: 'portal' }],
    sources: [wiki('Segesta'), italia('sicilia/calatafimi/luoghi-della-cultura/parco-archeologico-di-segesta')],
  },
  {
    id: 'trapani-saline',
    name: 'Trapani e le saline',
    zone: 'Trapani e Paceco',
    source: 'https://www.italia.it/it/sicilia/trapani/saline-di-trapani',
    verifiedAt: VERIFIED_AT,
    // Punto sulla città di Trapani: le saline sono sulla costa a sud, tra Trapani e Paceco.
    coordinates: { lat: 38.0176, lng: 12.5365 },
    coordManual: true,
    coordSource: wiki('Trapani'),
    commitment: { value: 'full', basis: 'consiglio' },
    themes: ['natura', 'mare', 'borghi'],
    see: ['saline', 'museoSale'],
    timings: [],
    transit: [
      {
        mode: 'bus',
        lines: [],
        operator: 'Segesta Autolinee, Autoservizi Salemi',
        check: { url: URLS.regioneBus, label: 'timetable' },
        note: 'busOperators',
        sources: [ref('https://www.omio.it/autobus/trapani/palermo', 'aggregator')],
      },
    ],
    links: [
      { url: 'https://www.italia.it/it/sicilia/trapani/saline-di-trapani', label: 'portal' },
      { url: URLS.regioneBus, label: 'timetable' },
    ],
    sources: [italia('sicilia/trapani/saline-di-trapani')],
  },
  {
    id: 'zingaro',
    name: 'Riserva dello Zingaro',
    zone: 'Scopello e San Vito Lo Capo',
    source: 'https://www.riservazingaro.it/',
    verifiedAt: VERIFIED_AT,
    coordinates: { lat: 38.0817, lng: 12.8085 },
    coordSource: ref(URLS.zingaroHowTo, 'official'),
    commitment: { value: 'full', basis: 'consiglio' },
    themes: ['natura', 'mare'],
    // «aperte tutti i giorni dalle 8:00 alle 16:00» (riservazingaro.it, home).
    hours: everyDay([{ from: '08:00', to: '16:00' }]),
    officialUrl: URLS.zingaro,
    see: ['sentieri', 'cale'],
    timings: [
      { key: 'trailCoastal', minutes: 120, source: ref(URLS.zingaroTrails, 'official') },
      { key: 'trailMidCoast', minutes: 180, source: ref(URLS.zingaroTrails, 'official') },
      { key: 'trailHigh', minutes: 240, source: ref(URLS.zingaroTrails, 'official') },
    ],
    transit: [],
    links: [
      { url: URLS.zingaro, label: 'site' },
      { url: URLS.zingaroHowTo, label: 'howToGet' },
    ],
    beachId: 'zingaro',
    sources: [ref(URLS.zingaro, 'official')],
  },
];

export const DAY_PARTS = ['mattina', 'pomeriggio', 'giornata'] as const;
export type DayPart = (typeof DAY_PARTS)[number];

export interface ItineraryStop {
  /** Una gita (`kind: 'trip'`) o una spiaggia della sezione Spiagge. */
  kind: 'trip' | 'beach';
  id: string;
  part: DayPart;
}

/** Proposte di giornata: consigli nostri (non fonti). Testi: `itineraries.<id>`. */
export interface Itinerary {
  id: 'monrealeBagheria' | 'villeEMare' | 'cefaluIntera' | 'ovest' | 'trapaniErice' | 'corleone';
  stops: readonly ItineraryStop[];
}

export const ITINERARIES: readonly Itinerary[] = [
  { id: 'cefaluIntera', stops: [{ kind: 'trip', id: 'cefalu', part: 'giornata' }] },
  {
    id: 'villeEMare',
    stops: [
      { kind: 'trip', id: 'bagheria', part: 'mattina' },
      { kind: 'beach', id: 'capo-zafferano', part: 'pomeriggio' },
    ],
  },
  {
    id: 'monrealeBagheria',
    stops: [
      { kind: 'trip', id: 'monreale', part: 'mattina' },
      { kind: 'trip', id: 'bagheria', part: 'pomeriggio' },
    ],
  },
  {
    id: 'ovest',
    stops: [
      { kind: 'trip', id: 'zingaro', part: 'mattina' },
      { kind: 'trip', id: 'segesta', part: 'pomeriggio' },
    ],
  },
  {
    id: 'trapaniErice',
    stops: [
      { kind: 'trip', id: 'erice', part: 'mattina' },
      { kind: 'trip', id: 'trapani-saline', part: 'pomeriggio' },
    ],
  },
  { id: 'corleone', stops: [{ kind: 'trip', id: 'corleone', part: 'giornata' }] },
];

export const tripById = (id: string): Trip | undefined => TRIPS.find((trip) => trip.id === id);
