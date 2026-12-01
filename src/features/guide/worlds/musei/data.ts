// I luoghi di cultura di Palermo e Monreale. Orari, prezzi, prime domeniche gratuite e biglietterie
// vengono dall'elenco «Orari d'apertura dei principali luoghi di interesse» del Comune di Palermo
// (Ufficio Turismo), ultimo aggiornamento 9 settembre 2026, letto il 2026-12-01; dove il luogo ha un
// sito ufficiale più preciso (Fondazione Federico II, Teatro Massimo, Orto botanico, Cattedrale) la
// riga lo cita in `moreSources`. Le coordinate sono la proprietà P625 della voce di Wikidata.
// Dove la fonte tace o si contraddice si scrive meno, non di più (vedi `hoursNote`).
import type { Period, Schedule, Slot } from './schedule';
import type { Itinerary, MuseumPlace } from './types';

export const MUSEUMS_VERIFIED_AT = '2026-12-01';
const COMUNE = 'https://turismo.comune.palermo.it/js/server/uploads/new/_17092026065036.pdf';
const wikidata = (id: string) => `https://www.wikidata.org/wiki/${id}`;

const slot = (from: string, to: string, extra: Partial<Slot> = {}): Slot => ({ from, to, ...extra });
const MON_SAT = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;
const EVERY_DAY = [...MON_SAT, 'sun'] as const;
type Day = (typeof EVERY_DAY)[number];
const on = (days: readonly Day[], slots: Slot[]): Period['hours'] => Object.fromEntries(days.map((d) => [d, slots]));

/** Stesse fasce tutti i giorni, in un solo periodo senza stagione. */
const always = (hours: Period['hours'], extra: Partial<Schedule> = {}): Schedule => ({ periods: [{ hours }], ...extra });

// Orto botanico: apre alle 9 (domenica e festivi alle 10) e chiude secondo il mese; per settembre
// l'elenco non dà l'orario di chiusura, quindi si chiede di verificare.
const orto = (from: string, to: string, closes: string): Period => ({
  season: { from, to },
  hours: {
    ...on(MON_SAT, [slot('09:00', closes, { lastEntry: `${Number(closes.slice(0, 2)) - 1}:00`.padStart(5, '0') })]),
    sun: [slot('10:00', closes, { lastEntry: `${Number(closes.slice(0, 2)) - 1}:00`.padStart(5, '0') })],
  },
});

const SAN_CATALDO: Schedule = {
  periods: [
    { season: { from: '03-01', to: '10-31' }, hours: on(EVERY_DAY, [slot('10:00', '13:30'), slot('14:00', '18:00')]) },
    // Fino al 28 febbraio, anche negli anni bisestili (29).
    { season: { from: '11-01', to: '02-29' }, hours: on(EVERY_DAY, [slot('09:00', '13:30'), slot('14:00', '17:00')]) },
  ],
};

const sourceComune = { source: COMUNE, verifiedAt: MUSEUMS_VERIFIED_AT };

export const MUSEUM_PLACES: MuseumPlace[] = [
  {
    id: 'palazzo-normanni',
    name: 'Palazzo dei Normanni e Cappella Palatina',
    short: 'Palazzo Reale',
    zone: 'Albergheria',
    coordinates: { lat: 38.11128, lng: 13.35341 },
    coordinatesSource: wikidata('Q1473825'),
    address: 'Piazza del Parlamento 1',
    category: 'palace',
    unesco: true,
    // Le fasce sono gli «ultimi ingressi» (Fondazione Federico II); martedì e mercoledì la Cappella è aperta, gli Appartamenti Reali no.
    schedule: {
      periods: [{ hours: { ...on(['mon', 'tue', 'wed', 'thu', 'fri', 'sat'], [slot('08:30', '16:30', { toIsLastEntry: true })]), sun: [slot('08:30', '12:30', { toIsLastEntry: true })] } }],
      festiviAsSunday: true,
      closedOn: ['01-01', '12-25'],
    },
    price: { kind: 'paid', fullEur: 19, altEur: 15.5 },
    priceNote: true,
    hoursNote: true,
    phone: '+390917055611',
    officialUrl: 'https://www.federicosecondo.org/visita/',
    ticketUrl: 'https://federicosecondoonline.tm.vivaticket.com/biglietteria/listaEventiPub.do?tipoPagina=1&codice=',
    moreSources: [{ source: 'https://www.federicosecondo.org/visita/', verifiedAt: MUSEUMS_VERIFIED_AT }],
    ...sourceComune,
  },
  {
    id: 'cattedrale',
    name: 'Cattedrale di Palermo',
    short: 'Cattedrale',
    zone: 'Cassaro',
    coordinates: { lat: 38.11444, lng: 13.35611 },
    coordinatesSource: wikidata('Q1478407'),
    address: 'Via Vittorio Emanuele 490',
    category: 'church',
    unesco: true,
    schedule: { periods: [{ hours: { ...on(MON_SAT, [slot('07:00', '19:00')]), sun: [slot('12:00', '13:00'), slot('16:00', '17:30')] } }], festiviAsSunday: true },
    price: { kind: 'range', fromEur: 1, toEur: 18 },
    priceNote: true,
    hoursNote: true,
    areas: [
      {
        id: 'monumentale',
        name: 'Area Monumentale della Cattedrale',
        price: { kind: 'range', fromEur: 1, toEur: 18 },
        ticketUrl: 'https://www.ticket-shop-cattedraledipalermo.it/',
        schedule: {
          periods: [
            // Estate (aprile–ottobre).
            { season: { from: '04-01', to: '10-31' }, hours: { ...on(MON_SAT, [slot('09:30', '18:00')]), sun: [slot('10:00', '18:00')] } },
            // Inverno (novembre–marzo).
            { season: { from: '11-01', to: '03-31' }, hours: { ...on(['mon', 'tue', 'wed', 'thu', 'fri'], [slot('09:30', '14:00')]), sat: [slot('09:30', '17:30')], sun: [slot('09:00', '12:30')] } },
          ],
        },
      },
    ],
    phone: '+39091334373',
    officialUrl: 'https://www.cattedrale.palermo.it/',
    ticketUrl: 'https://www.ticket-shop-cattedraledipalermo.it/',
    moreSources: [{ source: 'https://www.cattedrale.palermo.it/', verifiedAt: MUSEUMS_VERIFIED_AT }],
    ...sourceComune,
  },
  {
    id: 'monreale-duomo',
    name: 'Duomo di Monreale',
    short: 'Monreale',
    zone: 'Monreale',
    coordinates: { lat: 38.08186, lng: 13.29207 },
    coordinatesSource: wikidata('Q1303856'),
    address: 'Piazza Guglielmo II, Monreale',
    category: 'church',
    unesco: true,
    schedule: { periods: [{ hours: { ...on(MON_SAT, [slot('09:00', '12:45'), slot('14:00', '16:45')]), sun: [slot('14:00', '17:00')] } }], festiviAsSunday: true },
    price: { kind: 'free' },
    hoursNote: true,
    areas: [
      {
        id: 'chiostro',
        name: 'Chiostro di Monreale',
        price: { kind: 'paid', fullEur: 8 },
        ticketUrl: 'https://www.coopculture.it/it/prodotti/biglietto-chiostro-di-santa-maria-nuova-monreale',
        schedule: { periods: [{ hours: { ...on(MON_SAT, [slot('09:00', '18:30')]), sun: [slot('09:00', '13:00')] } }], festiviAsSunday: true, firstSunday: {} },
      },
    ],
    phone: '+390916404413',
    ...sourceComune,
  },
  {
    id: 'teatro-massimo',
    name: 'Teatro Massimo',
    short: 'Teatro Massimo',
    zone: 'Politeama',
    coordinates: { lat: 38.12028, lng: 13.35722 },
    coordinatesSource: wikidata('Q261439'),
    address: 'Piazza Verdi',
    category: 'palace',
    unesco: false,
    schedule: {
      periods: [
        { season: { from: '04-01', to: '10-31' }, hours: on(EVERY_DAY, [slot('09:30', '19:00', { lastEntry: '18:20' })]) },
        { season: { from: '11-01', to: '03-31' }, hours: on(EVERY_DAY, [slot('09:30', '18:00', { lastEntry: '17:20' })]) },
      ],
    },
    price: { kind: 'paid', fullEur: 14 },
    priceNote: true,
    hoursNote: true,
    phone: '+390916053267',
    officialUrl: 'https://www.teatromassimo.it/visite-guidate/',
    ticketUrl: 'https://teatromassimo.eventim-inhouse.it/webshop/webticket/timeslot?tsproduction=33',
    moreSources: [{ source: 'https://www.teatromassimo.it/visite-guidate/', verifiedAt: MUSEUMS_VERIFIED_AT }],
    ...sourceComune,
  },
  {
    id: 'abatellis',
    name: 'Galleria Regionale di Palazzo Abatellis',
    short: 'Abatellis',
    zone: 'Kalsa',
    coordinates: { lat: 38.11667, lng: 13.37111 },
    coordinatesSource: wikidata('Q1255652'),
    address: 'Via Alloro 4',
    category: 'museum',
    unesco: false,
    schedule: {
      periods: [{ hours: { ...on(['tue', 'wed', 'thu', 'fri', 'sat'], [slot('09:00', '19:00')]), sun: [slot('09:00', '13:30')] } }],
      festiviAsSunday: true,
      firstSunday: {},
    },
    price: { kind: 'paid', fullEur: 10 },
    ...sourceComune,
  },
  {
    id: 'salinas',
    name: 'Museo archeologico regionale Antonio Salinas',
    short: 'Salinas',
    zone: 'Olivella',
    coordinates: { lat: 38.12095, lng: 13.36007 },
    coordinatesSource: wikidata('Q1954237'),
    address: 'Piazza Olivella 24',
    category: 'museum',
    unesco: false,
    schedule: {
      periods: [{ hours: { ...on(['tue', 'wed', 'thu', 'fri', 'sat'], [slot('09:00', '18:30')]), sun: [slot('09:00', '13:00')] } }],
      festiviAsSunday: true,
      firstSunday: {},
    },
    price: { kind: 'paid', fullEur: 8 },
    priceNote: true,
    phone: '+390916116805',
    ticketUrl: 'https://www.coopculture.it/it/prodotti/biglietto-museo-archeologico-regionale-antonino-salinas',
    ...sourceComune,
  },
  {
    id: 'martorana',
    name: 'Chiesa della Martorana',
    short: 'Martorana',
    zone: 'Piazza Bellini',
    coordinates: { lat: 38.11478, lng: 13.36287 },
    coordinatesSource: wikidata('Q1644597'),
    address: 'Piazza Bellini 3',
    category: 'church',
    unesco: true,
    // L'elenco scrive «18:30 (18:00 in inverno)» senza dire da quando: si usa l'orario più corto tutto l'anno.
    schedule: { periods: [{ hours: { ...on(MON_SAT, [slot('10:00', '18:00')]), sun: [slot('13:00', '18:00')] } }] },
    price: { kind: 'paid', fullEur: 4 },
    priceNote: true,
    hoursNote: true,
    phone: '+393701632162',
    ...sourceComune,
  },
  {
    id: 'san-cataldo',
    name: 'Chiesa di San Cataldo',
    short: 'San Cataldo',
    zone: 'Piazza Bellini',
    coordinates: { lat: 38.11472, lng: 13.3625 },
    coordinatesSource: wikidata('Q2066497'),
    address: 'Piazza Bellini 3',
    category: 'church',
    unesco: true,
    schedule: SAN_CATALDO,
    price: { kind: 'paid', fullEur: 2.5 },
    priceNote: true,
    phone: '+390912713837',
    ...sourceComune,
  },
  {
    id: 'san-giovanni-eremiti',
    name: 'San Giovanni degli Eremiti',
    short: 'Eremiti',
    zone: 'Albergheria',
    coordinates: { lat: 38.10972, lng: 13.35472 },
    coordinatesSource: wikidata('Q745359'),
    address: 'Via dei Benedettini 20',
    category: 'church',
    unesco: true,
    schedule: {
      periods: [{ hours: { ...on(MON_SAT, [slot('09:00', '19:00', { lastEntry: '18:30' })]), sun: [slot('09:00', '13:30', { lastEntry: '13:00' })] } }],
      festiviAsSunday: true,
      firstSunday: {},
    },
    price: { kind: 'paid', fullEur: 8 },
    phone: '+390916515019',
    ...sourceComune,
  },
  {
    id: 'catacombe-cappuccini',
    name: 'Catacombe dei Cappuccini',
    short: 'Cappuccini',
    zone: 'Cuba-Calatafimi',
    coordinates: { lat: 38.11167, lng: 13.33917 },
    coordinatesSource: wikidata('Q1728834'),
    address: 'Piazza Cappuccini 1',
    category: 'site',
    unesco: false,
    schedule: always(on(EVERY_DAY, [slot('09:00', '17:30', { lastEntry: '17:10' })])),
    price: { kind: 'paid', fullEur: 5 },
    phone: '+390916527389',
    ...sourceComune,
  },
  {
    id: 'quattro-canti',
    name: 'Quattro Canti',
    short: 'Quattro Canti',
    zone: 'Centro storico',
    coordinates: { lat: 38.11568, lng: 13.36149 },
    coordinatesSource: wikidata('Q1665695'),
    address: 'Piazza Vigliena',
    category: 'site',
    unesco: false,
    schedule: { periods: [], always: true },
    price: { kind: 'none' },
    ...sourceComune,
  },
  {
    id: 'zisa',
    name: 'Castello della Zisa',
    short: 'Zisa',
    zone: 'Zisa',
    coordinates: { lat: 38.11578, lng: 13.3411 },
    coordinatesSource: wikidata('Q1000054'),
    address: 'Piazza Guglielmo il Buono',
    category: 'palace',
    unesco: true,
    schedule: {
      periods: [{ hours: { ...on(['tue', 'wed', 'thu', 'fri', 'sat'], [slot('09:00', '18:30')]), sun: [slot('09:00', '13:00')] } }],
      festiviAsSunday: true,
      firstSunday: { needsBooking: true },
    },
    price: { kind: 'paid', fullEur: 8 },
    priceNote: true,
    phone: '+390917234015',
    ticketUrl: 'https://www.coopculture.it/it/prodotti/biglietto-castello-della-zisa',
    ...sourceComune,
  },
  {
    id: 'orto-botanico',
    name: 'Orto botanico',
    short: 'Orto botanico',
    zone: 'Kalsa',
    coordinates: { lat: 38.1125, lng: 13.3725 },
    coordinatesSource: wikidata('Q894656'),
    address: 'Via Lincoln 2',
    category: 'site',
    unesco: false,
    schedule: {
      periods: [
        orto('03-01', '03-31', '18:00'),
        orto('04-01', '04-30', '19:00'),
        orto('05-01', '08-31', '20:00'),
        // Settembre: l'elenco del Comune non dà la chiusura.
        { season: { from: '09-01', to: '09-30' }, hours: {}, unknown: true },
        orto('10-01', '10-31', '18:00'),
        orto('11-01', '02-29', '17:00'),
      ],
      festiviAsSunday: true,
      closedOn: ['01-01', '12-25'],
    },
    price: { kind: 'paid', fullEur: 8 },
    priceNote: true,
    hoursNote: true,
    phone: '+3909123891236',
    officialUrl: 'https://ortobotanico.unipa.it/',
    ticketUrl: 'https://www.coopculture.it/it/prodotti/biglietto-orto-botanico-delluniversita-degli-studi-di-palermo',
    moreSources: [
      { source: 'https://ortobotanico.unipa.it/orari.html', verifiedAt: MUSEUMS_VERIFIED_AT },
      { source: 'https://ortobotanico.unipa.it/tariffe.html', verifiedAt: MUSEUMS_VERIFIED_AT },
    ],
    ...sourceComune,
  },
  {
    id: 'steri',
    name: 'Palazzo Steri-Chiaramonte',
    short: 'Steri',
    zone: 'Kalsa',
    coordinates: { lat: 38.11765, lng: 13.37012 },
    coordinatesSource: wikidata('Q2047529'),
    address: 'Piazza Marina 59',
    category: 'palace',
    unesco: false,
    schedule: {
      periods: [
        { season: { from: '03-01', to: '10-31' }, hours: on(EVERY_DAY, [slot('09:00', '19:00')]) },
        { season: { from: '11-01', to: '02-29' }, hours: on(EVERY_DAY, [slot('09:00', '17:00')]) },
      ],
    },
    price: { kind: 'paid', fullEur: 8 },
    priceNote: true,
    phone: '+3909123893780',
    ticketUrl: 'https://www.coopculture.it/it/prodotti/biglietto-steri-palazzo-chiaromonte',
    ...sourceComune,
  },
  {
    id: 'gam',
    name: "Galleria d'Arte Moderna (GAM)",
    short: 'GAM',
    zone: 'Kalsa',
    coordinates: { lat: 38.11516, lng: 13.3657 },
    coordinatesSource: wikidata('Q1492337'),
    address: "Via Sant'Anna 21",
    category: 'museum',
    unesco: false,
    schedule: always(on(EVERY_DAY, [slot('09:30', '18:30')]), { firstSunday: {} }),
    price: { kind: 'paid', fullEur: 10 },
    ticketUrl: 'https://www.ticketone.it/artist/gam-palermo',
    ...sourceComune,
  },
  {
    id: 'marionette',
    name: 'Museo internazionale delle Marionette Pasqualino',
    short: 'Marionette',
    zone: 'Kalsa',
    coordinates: { lat: 38.11855, lng: 13.37071 },
    coordinatesSource: wikidata('Q1954250'),
    address: 'Piazzetta Antonio Pasqualino 5',
    category: 'museum',
    unesco: false,
    schedule: {
      periods: [{ hours: { ...on(['tue', 'wed', 'thu', 'fri', 'sat'], [slot('10:00', '18:00')]), mon: [slot('10:00', '14:00')], sun: [slot('10:00', '14:00')] } }],
      festiviAsSunday: true,
      firstSunday: {},
    },
    price: { kind: 'paid', fullEur: 5, altEur: 10 },
    priceNote: true,
    phone: '+39091328060',
    officialUrl: 'https://www.museodellemarionette.it',
    ...sourceComune,
  },
  {
    id: 'ponte-ammiraglio',
    name: "Ponte dell'Ammiraglio",
    short: 'Ponte',
    zone: 'Brancaccio',
    coordinates: { lat: 38.105, lng: 13.375 },
    coordinatesSource: wikidata('Q1262976'),
    address: "Piazza Ponte dell'Ammiraglio",
    category: 'site',
    unesco: true,
    schedule: { periods: [], always: true },
    price: { kind: 'free' },
    ...sourceComune,
  },
  {
    id: 'palazzina-cinese',
    name: 'Palazzina Cinese',
    short: 'Pal. Cinese',
    zone: 'Parco della Favorita',
    coordinates: { lat: 38.16655, lng: 13.33037 },
    coordinatesSource: wikidata('Q2047508'),
    address: 'Via Duca degli Abruzzi 1',
    category: 'palace',
    unesco: false,
    // Domenica chiusa tranne la prima del mese (9:00–13:00, gratuita).
    schedule: {
      periods: [{ hours: { ...on(['tue', 'wed', 'thu'], [slot('09:00', '13:00')]), fri: [slot('09:00', '18:00')], sat: [slot('09:00', '18:00')] } }],
      firstSunday: { slots: [slot('09:00', '13:00')] },
    },
    price: { kind: 'paid', fullEur: 4 },
    phone: '+390917234015',
    ...sourceComune,
  },
  {
    id: 'santa-cita',
    name: 'Oratorio di Santa Cita',
    short: 'Santa Cita',
    zone: 'Kalsa',
    coordinates: { lat: 38.12089, lng: 13.36377 },
    coordinatesSource: wikidata('Q1562597'),
    address: 'Via Valverde 3',
    category: 'church',
    unesco: false,
    schedule: {
      periods: [
        { season: { from: '03-01', to: '10-31' }, hours: on(['mon', 'wed', 'thu', 'fri', 'sat', 'sun'], [slot('10:00', '13:30'), slot('14:00', '18:00')]) },
        { season: { from: '11-01', to: '02-29' }, hours: on(['mon', 'wed', 'thu', 'fri', 'sat', 'sun'], [slot('09:00', '13:30'), slot('14:00', '17:00')]) },
      ],
    },
    price: { kind: 'paid', fullEur: 6 },
    priceNote: true,
    phone: '+390912713837',
    ...sourceComune,
  },
];

export const MUSEUM_BY_ID: Record<string, MuseumPlace> = Object.fromEntries(MUSEUM_PLACES.map((place) => [place.id, place]));

/** Due giri a piedi: l'itinerario UNESCO di mezza giornata e un giro tra i musei della Kalsa. */
export const ITINERARIES: Itinerary[] = [
  { id: 'arabo-normanno', stops: ['palazzo-normanni', 'san-giovanni-eremiti', 'cattedrale', 'quattro-canti', 'martorana', 'san-cataldo'] },
  { id: 'kalsa', stops: ['gam', 'steri', 'marionette', 'abatellis', 'orto-botanico'] },
];
