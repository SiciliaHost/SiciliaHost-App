// Spiagge della Guida di Palermo. I fatti stanno qui (con fonte e data); la prosa sta in
// src/i18n/app/guide-spiagge.<lingua>.json, con le chiavi `places.<id>`.
//
// Cosa NON c'è, di proposito: «adatta ai bambini», «lido o libera», «prezzo del lido», stagione.
// Nessuna fonte letta lo dice con certezza; i filtri su quelle cose non esistono finché non c'è un
// dato vero.
import { everyDay } from '../../hours';
import type { GuidePlace } from '../../model';

import { ref, URLS, VERIFIED_AT, type OfficialLink, type SourceRef, type TransitOption } from './sources';

export const BEACH_IDS = [
  'mondello',
  'sferracavallo',
  'barcarello',
  'isola-delle-femmine',
  'capo-zafferano',
  'cefalu',
  'zingaro',
  'san-vito-lo-capo',
] as const;
export type BeachId = (typeof BEACH_IDS)[number];

/** Come è fatto il fondo, **solo** se una fonte lo scrive. */
export type BeachGround = 'sabbia' | 'ciottoli' | 'scogli';

/** Una spiaggia: un `GuidePlace` della guida con i dati che solo le spiagge hanno. */
export interface Beach extends GuidePlace {
  id: BeachId;
  /** `coordinates` è il punto della località (non il lido): basta per la distanza e per «Apri in Mappe». */
  coordSource: SourceRef;
  /** true: punto scritto a mano (la fonte non dà un punto affidabile); il test ne controlla la plausibilità. */
  coordManual?: true;
  ground?: { value: BeachGround; source: SourceRef };
  /** Dentro una riserva naturale. */
  reserve?: boolean;
  /** Distanza su strada da Palermo, solo se una fonte la scrive riferita a Palermo senza ambiguità. */
  roadKm?: { km: number; source: SourceRef };
  transit: TransitOption[];
  /** Dove controllare orari, accessi e avvisi. */
  links: OfficialLink[];
  sources: SourceRef[];
}

const wiki = (title: string) => ref(URLS.wiki(title), 'reference');

const trainSferracavallo: TransitOption = {
  mode: 'train',
  lines: [],
  operator: 'Trenitalia',
  check: { url: URLS.trenitalia, label: 'timetable' },
  note: 'coastLine',
  sources: [wiki('Sferracavallo')],
};
const busSferracavallo: TransitOption = {
  mode: 'bus',
  lines: ['616', '628'],
  operator: 'AMAT',
  check: { url: URLS.amatRoutes, label: 'timetable' },
  sources: [wiki('Sferracavallo')],
};

export const BEACHES: readonly Beach[] = [
  {
    id: 'mondello',
    name: 'Mondello',
    zone: 'Mondello',
    source: 'https://it.wikipedia.org/wiki/Mondello',
    verifiedAt: VERIFIED_AT,
    // La pagina Wikipedia riporta qui le coordinate del centro di Palermo; il punto è scritto a mano
    // sulla baia (un test controlla che stia a 6-10 km dal centro, come dice la fonte: «circa 7 km»).
    coordinates: { lat: 38.2, lng: 13.3225 },
    coordManual: true,
    coordSource: wiki('Mondello'),
    ground: { value: 'sabbia', source: wiki('Mondello') },
    transit: [
      {
        mode: 'bus',
        lines: ['806', '704'],
        operator: 'AMAT',
        check: { url: URLS.amatRoutes, label: 'timetable' },
        sources: [ref('https://www.amat.pa.it/category/autobus/', 'official'), wiki('Mondello')],
      },
    ],
    links: [{ url: URLS.amatRoutes, label: 'timetable' }],
    sources: [wiki('Mondello')],
  },
  {
    id: 'sferracavallo',
    name: 'Sferracavallo',
    zone: 'Sferracavallo',
    source: 'https://it.wikipedia.org/wiki/Sferracavallo',
    verifiedAt: VERIFIED_AT,
    coordinates: { lat: 38.1994, lng: 13.2789 },
    coordSource: wiki('Sferracavallo'),
    ground: { value: 'scogli', source: wiki('Sferracavallo') },
    transit: [busSferracavallo, trainSferracavallo],
    links: [{ url: URLS.amatRoutes, label: 'timetable' }],
    sources: [wiki('Sferracavallo')],
  },
  {
    id: 'barcarello',
    name: 'Barcarello',
    zone: 'Sferracavallo',
    source: 'https://it.wikipedia.org/wiki/Sferracavallo',
    verifiedAt: VERIFIED_AT,
    // Località a sud di Sferracavallo: punto approssimato alla località.
    coordinates: { lat: 38.1955, lng: 13.2765 },
    coordManual: true,
    coordSource: wiki('Sferracavallo'),
    ground: { value: 'scogli', source: wiki('Sferracavallo') },
    transit: [busSferracavallo, trainSferracavallo],
    links: [{ url: URLS.amatRoutes, label: 'timetable' }],
    sources: [wiki('Sferracavallo')],
  },
  {
    id: 'isola-delle-femmine',
    name: 'Isola delle Femmine',
    zone: 'Isola delle Femmine',
    source: 'https://it.wikipedia.org/wiki/Isola_delle_Femmine',
    verifiedAt: VERIFIED_AT,
    coordinates: { lat: 38.2, lng: 13.25 },
    coordSource: wiki('Isola_delle_Femmine'),
    ground: { value: 'scogli', source: wiki('Isola_delle_Femmine') },
    reserve: true,
    transit: [
      {
        mode: 'train',
        lines: [],
        operator: 'Trenitalia',
        check: { url: URLS.trenitalia, label: 'timetable' },
        note: 'coastLine',
        sources: [wiki('Isola_delle_Femmine')],
      },
      {
        mode: 'bus',
        lines: ['628', '628p'],
        operator: 'AMAT',
        check: { url: URLS.amatRoutes, label: 'timetable' },
        sources: [wiki('Isola_delle_Femmine')],
      },
    ],
    links: [{ url: URLS.amatRoutes, label: 'timetable' }],
    sources: [wiki('Isola_delle_Femmine')],
  },
  {
    id: 'capo-zafferano',
    name: 'Capo Zafferano',
    zone: 'Aspra',
    source: 'https://it.wikipedia.org/wiki/Capo_Zafferano',
    verifiedAt: VERIFIED_AT,
    coordinates: { lat: 38.1111, lng: 13.5361 },
    coordSource: wiki('Capo_Zafferano'),
    ground: { value: 'scogli', source: wiki('Capo_Zafferano') },
    // Nessun mezzo pubblico scritto da una fonte: l'accesso descritto è in auto, dalla SS 113.
    transit: [],
    links: [],
    sources: [wiki('Capo_Zafferano')],
  },
  {
    id: 'cefalu',
    name: 'Cefalù',
    zone: 'Cefalù',
    source: 'https://it.wikipedia.org/wiki/Cefal%C3%B9',
    verifiedAt: VERIFIED_AT,
    coordinates: { lat: 38.0394, lng: 14.0219 },
    coordSource: wiki('Cefal%C3%B9'),
    ground: { value: 'sabbia', source: wiki('Cefal%C3%B9') },
    roadKm: { km: 70, source: wiki('Cefal%C3%B9') },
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
    ],
    sources: [wiki('Cefal%C3%B9')],
  },
  {
    id: 'zingaro',
    name: 'Riserva dello Zingaro',
    zone: 'Scopello e San Vito Lo Capo',
    source: 'https://www.riservazingaro.it/',
    verifiedAt: VERIFIED_AT,
    // Ingresso sud (Scopello): coordinate scritte dalla riserva.
    coordinates: { lat: 38.0817, lng: 12.8085 },
    coordSource: ref(URLS.zingaroHowTo, 'official'),
    ground: { value: 'ciottoli', source: ref('https://www.riservazingaro.it/territorio_e_tradizione/', 'official') },
    reserve: true,
    // «Le Riserve dello Zingaro e di Monte Cofano sono aperte tutti i giorni dalle 8:00 alle 16:00» (home).
    hours: everyDay([{ from: '08:00', to: '16:00' }]),
    officialUrl: URLS.zingaro,
    transit: [],
    links: [
      { url: URLS.zingaro, label: 'site' },
      { url: URLS.zingaroHowTo, label: 'howToGet' },
    ],
    sources: [ref(URLS.zingaro, 'official'), ref(URLS.zingaroHowTo, 'official')],
  },
  {
    id: 'san-vito-lo-capo',
    name: 'San Vito Lo Capo',
    zone: 'San Vito Lo Capo',
    source: 'https://it.wikipedia.org/wiki/San_Vito_Lo_Capo',
    verifiedAt: VERIFIED_AT,
    coordinates: { lat: 38.1667, lng: 12.75 },
    coordSource: wiki('San_Vito_Lo_Capo'),
    ground: { value: 'sabbia', source: wiki('San_Vito_Lo_Capo') },
    transit: [
      {
        mode: 'bus',
        lines: [],
        operator: 'AST',
        check: { url: URLS.regioneBus, label: 'timetable' },
        note: 'regionBusTables',
        sources: [wiki('San_Vito_Lo_Capo')],
      },
    ],
    links: [{ url: URLS.regioneBus, label: 'timetable' }],
    sources: [wiki('San_Vito_Lo_Capo')],
  },
];

/** Dati ufficiali della Riserva dello Zingaro (riservazingaro.it, letti il 2026-12-01). */
export const ZINGARO = {
  /** «aperte tutti i giorni dalle 8:00 alle 16:00» (home della riserva). */
  hours: { open: '08:00', close: '16:00', source: ref(URLS.zingaro, 'official') },
  /** Distanza dal borgo di Scopello (ingresso sud) e da San Vito Lo Capo (ingresso nord). */
  entrances: { southKmFromScopello: 1, northKmFromSanVito: 12, source: ref(URLS.zingaroHowTo, 'official') },
  trails: [
    { id: 'costiero', km: 7, hours: 2, oneWay: true, from: 'sud', to: 'nord' },
    { id: 'mezza-costa', km: 7.5, hours: 3, oneWay: false, from: 'nord', to: 'uzzo' },
    { id: 'alto', km: 8, hours: 4, oneWay: false, from: 'sud', to: 'uzzo' },
    { id: 'passo-del-lupo', km: 13, hours: 7.5, oneWay: false, from: 'nord', to: 'marinella' },
  ],
  trailsSource: ref(URLS.zingaroTrails, 'official'),
} as const;

export const beachById = (id: string): Beach | undefined => BEACHES.find((beach) => beach.id === id);
