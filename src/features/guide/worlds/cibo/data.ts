// Mercati storici e piatti di strada. Mercati: schede del Comune di Palermo («Palermo Welcome»,
// sezione Mercati storici), lette il 2026-12-01; descrizioni delle vie e dei banchi dalle voci di
// Wikipedia indicate. Coordinate: proprietà P625 di Wikidata. Nessun locale privato.
// Piatti: voci di Wikipedia indicate (e la risposta dell'Accademia della Crusca per arancina/arancino).
// «PAT» solo dove la voce o l'elenco dei prodotti agroalimentari tradizionali lo dicono per quel piatto.
import type { Dish, Market, WalkStop } from './types';

export const CIBO_VERIFIED_AT = '2026-12-01';
const verifiedAt = CIBO_VERIFIED_AT;
const welcome = (id: number) => ({ source: `https://turismo.comune.palermo.it/palermo-welcome-luogo-dettaglio.php?tp=68&det=24&id=${id}`, verifiedAt });
const wiki = (path: string) => ({ source: `https://it.wikipedia.org/wiki/${path}`, verifiedAt });
const wikidata = (id: string) => `https://www.wikidata.org/wiki/${id}`;
const PAT_LIST = { source: 'https://it.wikipedia.org/wiki/Prodotti_agroalimentari_tradizionali_siciliani', verifiedAt };
const PAT_MASAF = { source: 'https://www.masaf.gov.it/flex/cm/pages/ServeBLOB.php/L/IT/IDPagina/3276', verifiedAt };

const ALL_WEEK = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;

export const MARKETS: Market[] = [
  {
    id: 'ballaro',
    name: 'Ballarò',
    area: 'Piazza Ballarò, da Casa Professa a corso Tukory',
    coordinates: { lat: 38.1124, lng: 13.36008 },
    coordinatesSource: wikidata('Q3633390'),
    // Comune: «Dal lunedì al sabato dalle ore 07,30 alle ore 20,00. Domenica prevalentemente solo mattina.»
    hours: {
      fixed: Object.fromEntries((['mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const).map((d) => [d, [{ from: '07:30', to: '20:00' }]])),
      loose: { sun: ['morning'] },
    },
    dishes: ['panelle', 'crocche', 'quarume', 'pani-ca-meusa'],
    moreSources: [wiki('Ballar%C3%B2_(Palermo)')],
    ...welcome(279),
  },
  {
    id: 'vucciria',
    name: 'Vucciria',
    area: 'Piazza Caracciolo, via Argenteria fino a piazza Garraffello',
    coordinates: { lat: 38.1174, lng: 13.36374 },
    coordinatesSource: wikidata('Q4016587'),
    hours: { loose: Object.fromEntries(ALL_WEEK.map((d) => [d, ['morning', 'afternoon']])) },
    dishes: ['panelle', 'crocche', 'pani-ca-meusa', 'stigghiola'],
    moreSources: [wiki('Vucciria')],
    ...welcome(280),
  },
  {
    id: 'capo',
    name: 'Il Capo',
    area: 'Via Carini, via Beati Paoli, via Sant’Agostino, via Cappuccinelle',
    // Wikidata non ha le coordinate del mercato: si usa Porta Carini, l'ingresso principale.
    coordinates: { lat: 38.11923, lng: 13.35374 },
    coordinatesSource: wikidata('Q3908694'),
    hours: { loose: Object.fromEntries(ALL_WEEK.map((d) => [d, ['morning', 'afternoon']])) },
    dishes: ['sfincione', 'panelle', 'crocche'],
    moreSources: [wiki('Il_Capo_(Palermo)')],
    ...welcome(281),
  },
  {
    id: 'borgo-vecchio',
    name: 'Borgo Vecchio',
    area: 'Via Principe di Scordia, via Scinà, via Ximenes',
    // Centro del quartiere «Borgo Vecchio - Principe di Scordia» (Wikidata).
    coordinates: { lat: 38.12816, lng: 13.35858 },
    coordinatesSource: wikidata('Q3642553'),
    hours: { loose: Object.fromEntries(ALL_WEEK.map((d) => [d, ['morning']])) },
    dishes: [],
    moreSources: [{ source: 'https://www.balarm.it/luoghi/mercato-di-borgo-vecchio-palermo-1433', verifiedAt }],
    ...welcome(282),
  },
];

export const MARKET_BY_ID: Record<string, Market> = Object.fromEntries(MARKETS.map((m) => [m.id, m]));

export const DISHES: Dish[] = [
  {
    id: 'pani-ca-meusa',
    name: 'Pani câ meusa',
    kind: 'street',
    warnings: ['offal', 'gluten', 'sesame', 'lard'],
    variantWarnings: ['dairy'],
    when: ['market'],
    pat: false,
    sources: [wiki('Pani_c%C3%A2_m%C3%A8usa')],
  },
  {
    id: 'panelle',
    name: 'Panelle',
    kind: 'street',
    warnings: ['fried'],
    variantWarnings: ['gluten', 'lard'],
    when: ['market', 'santaLucia'],
    pat: false,
    sources: [wiki('Panella')],
  },
  {
    id: 'crocche',
    name: 'Crocchè',
    kind: 'street',
    warnings: ['fried'],
    variantWarnings: ['eggs', 'dairy', 'gluten', 'meat'],
    when: ['market'],
    pat: false,
    sources: [wiki('Crocch%C3%A8')],
  },
  {
    id: 'arancina',
    name: 'Arancina',
    kind: 'street',
    warnings: ['gluten', 'fried'],
    variantWarnings: ['meat', 'dairy', 'nuts', 'fish'],
    when: ['anytime', 'santaLucia'],
    pat: true,
    sources: [
      wiki('Arancino'),
      { source: 'https://accademiadellacrusca.it/it/lingua-italiana/consulenza-linguistica/domande-risposte/si-dice-arancino-arancina', verifiedAt },
      PAT_LIST,
      PAT_MASAF,
    ],
  },
  {
    id: 'sfincione',
    name: 'Sfincione',
    kind: 'street',
    warnings: ['gluten', 'dairy', 'fish'],
    variantWarnings: [],
    when: ['market'],
    pat: true,
    sources: [wiki('Sfincione'), PAT_LIST, PAT_MASAF],
  },
  {
    id: 'stigghiola',
    name: 'Stigghiola',
    kind: 'street',
    warnings: ['offal'],
    variantWarnings: [],
    when: ['market'],
    pat: false,
    sources: [wiki('Stigghiola')],
  },
  {
    id: 'frittola',
    name: 'Frittola',
    kind: 'street',
    warnings: ['offal', 'lard'],
    variantWarnings: ['gluten', 'sesame'],
    when: ['market'],
    pat: false,
    sources: [wiki('Frittola_(gastronomia_palermitana)')],
  },
  {
    id: 'quarume',
    name: 'Quarume',
    kind: 'street',
    warnings: ['offal'],
    variantWarnings: [],
    when: ['market', 'anytime'],
    pat: false,
    sources: [wiki('Caldume')],
  },
  {
    id: 'iris',
    name: 'Iris',
    kind: 'sweet',
    warnings: ['gluten', 'dairy', 'eggs', 'fried'],
    variantWarnings: ['nuts'],
    when: ['anytime'],
    pat: true,
    sources: [wiki('Iris_(gastronomia)')],
  },
  {
    id: 'cannolo',
    name: 'Cannolo',
    kind: 'sweet',
    warnings: ['gluten', 'dairy', 'lard', 'fried'],
    variantWarnings: [],
    when: ['carnival', 'anytime'],
    pat: true,
    sources: [wiki('Cannolo_siciliano'), PAT_LIST, PAT_MASAF],
  },
  {
    id: 'cassata',
    name: 'Cassata',
    kind: 'sweet',
    warnings: ['gluten', 'dairy', 'nuts'],
    variantWarnings: [],
    when: ['easter'],
    pat: true,
    sources: [wiki('Cassata_siciliana'), PAT_LIST, PAT_MASAF],
  },
  {
    id: 'granita',
    name: 'Granita con brioche',
    kind: 'sweet',
    warnings: ['gluten', 'eggs'],
    variantWarnings: ['nuts'],
    when: ['breakfast'],
    pat: true,
    sources: [wiki('Granita'), PAT_LIST],
  },
];

export const DISH_BY_ID: Record<string, Dish> = Object.fromEntries(DISHES.map((d) => [d.id, d]));

/** Il percorso a piedi: dal Capo alla Vucciria a Ballarò, tutti nel centro storico. */
export const FOOD_WALK: WalkStop[] = [
  { market: 'capo', dishes: ['sfincione', 'panelle'] },
  { market: 'vucciria', dishes: ['pani-ca-meusa', 'stigghiola'] },
  { market: 'ballaro', dishes: ['crocche', 'quarume'] },
];
