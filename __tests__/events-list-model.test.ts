import {
  activeFilterCount,
  applyEventsQuery,
  elidesUntil,
  eventPins,
  genreCounts,
  knownGenres,
  NO_EVENTS_QUERY,
  paginate,
  setQuick,
  setRange,
  withoutFeatured,
} from '@/features/events/list/eventsModel';

import { makeEvent } from './fixtures/events';

// Martedì 1 dicembre 2026, mezzogiorno a Roma. Il weekend è 4–6 dicembre.
const NOW = Date.parse('2026-12-01T12:00:00+01:00');
const at = (iso: string) => Date.parse(iso);
const evening = (id: string, day: string, extra = {}) =>
  makeEvent({ id, title: { it: id }, startAt: at(`${day}T21:00:00+01:00`), endAt: at(`${day}T23:00:00+01:00`), ...extra });

const events = [
  makeEvent({ id: 'finito', startAt: at('2026-11-20T20:00:00+01:00'), endAt: at('2026-11-20T23:00:00+01:00'), genres: ['mercati'] }),
  makeEvent({ id: 'mostra', startAt: at('2026-11-15T09:00:00+01:00'), endAt: at('2027-01-06T20:00:00+01:00'), genres: ['arte-cultura'], priceInfo: 'Ingresso libero' }),
  evening('oggi', '2026-12-01', { genres: ['musica'], priceInfo: '15 €' }),
  evening('domani', '2026-12-02', { genres: ['teatro-spettacolo'], priceInfo: 'Gratis' }),
  evening('sabato', '2026-12-05', { genres: ['musica'], priceInfo: 'Gratuito' }),
  evening('lunedi', '2026-12-07', { genres: ['musica'] }),
];
const ids = (list: { id: string }[]) => list.map((event) => event.id);
const run = (query = NO_EVENTS_QUERY) => ids(applyEventsQuery(events, query, NOW));

describe('filtri dell’elenco eventi', () => {
  it('senza filtri: niente finiti, prima gli eventi in corso poi gli altri per inizio', () => {
    expect(run()).toEqual(['mostra', 'oggi', 'domani', 'sabato', 'lunedi']);
  });

  it('per categoria', () => {
    expect(run({ ...NO_EVENTS_QUERY, genre: 'musica' })).toEqual(['oggi', 'sabato', 'lunedi']);
  });

  it('«Solo gratis» guarda priceInfo; senza priceInfo non è gratis', () => {
    expect(run({ ...NO_EVENTS_QUERY, free: true })).toEqual(['mostra', 'domani', 'sabato']);
  });

  it('«Solo oggi» include anche ciò che è in corso oggi', () => {
    expect(run(setQuick(NO_EVENTS_QUERY, 'today'))).toEqual(['mostra', 'oggi']);
  });

  it('«Solo domani»', () => {
    expect(run(setQuick(NO_EVENTS_QUERY, 'tomorrow'))).toEqual(['mostra', 'domani']);
  });

  it('«Questo weekend» (da venerdì a domenica)', () => {
    expect(run(setQuick(NO_EVENTS_QUERY, 'weekend'))).toEqual(['mostra', 'sabato']);
  });

  it('«domani» a fine mese e a fine anno passa il mese e l’anno', () => {
    const lastNight = at('2026-12-31T12:00:00+01:00');
    const list = [evening('capodanno', '2026-12-31'), evening('primo', '2027-01-01')];
    expect(ids(applyEventsQuery(list, setQuick(NO_EVENTS_QUERY, 'tomorrow'), lastNight))).toEqual(['primo']);
  });

  it('«gratis» si combina con tutto', () => {
    expect(run({ ...setQuick(NO_EVENTS_QUERY, 'tomorrow'), free: true })).toEqual(['mostra', 'domani']);
    expect(run({ ...NO_EVENTS_QUERY, free: true, genre: 'musica' })).toEqual(['sabato']);
    expect(run({ ...setRange(NO_EVENTS_QUERY, { from: '2026-12-05', to: '2026-12-07' }), free: true })).toEqual(['mostra', 'sabato']);
  });

  it('un giorno o un intervallo dal calendario', () => {
    expect(run(setRange(NO_EVENTS_QUERY, { from: '2026-12-05', to: '2026-12-05' }))).toEqual(['mostra', 'sabato']);
    expect(run(setRange(NO_EVENTS_QUERY, { from: '2026-12-02', to: '2026-12-05' }))).toEqual(['mostra', 'domani', 'sabato']);
  });

  it('un intervallo scritto al contrario si raddrizza', () => {
    expect(setRange(NO_EVENTS_QUERY, { from: '2026-12-09', to: '2026-12-03' }).range).toEqual({ from: '2026-12-03', to: '2026-12-09' });
  });

  it('oggi/domani/weekend e le date del calendario si escludono a vicenda', () => {
    const quick = setQuick(NO_EVENTS_QUERY, 'weekend');
    expect(setRange(quick, { from: '2026-12-02', to: '2026-12-02' })).toMatchObject({ quick: null, range: { from: '2026-12-02', to: '2026-12-02' } });
    const ranged = setRange(NO_EVENTS_QUERY, { from: '2026-12-02', to: '2026-12-02' });
    expect(setQuick(ranged, 'today')).toMatchObject({ quick: 'today', range: null });
    expect(setQuick(setQuick(NO_EVENTS_QUERY, 'today'), 'tomorrow').quick).toBe('tomorrow');
    expect(setRange(ranged, null).range).toBeNull();
  });

  it('conta i filtri attivi: quando e giorni scelti contano uno', () => {
    expect(activeFilterCount(NO_EVENTS_QUERY)).toBe(0);
    expect(activeFilterCount({ ...setQuick(NO_EVENTS_QUERY, 'today'), free: true, genre: 'musica' })).toBe(3);
    expect(activeFilterCount(setRange(NO_EVENTS_QUERY, { from: '2026-12-02', to: '2026-12-03' }))).toBe(1);
  });
});

describe('pagine da 10', () => {
  const items = Array.from({ length: 23 }, (_, i) => i);

  it('dieci per pagina', () => {
    const first = paginate(items, 0);
    expect(first).toMatchObject({ page: 0, pageCount: 3, total: 23, nextCount: 10 });
    expect(first.items).toEqual(items.slice(0, 10));
    expect(paginate(items, 1).items).toEqual(items.slice(10, 20));
  });

  it('l’ultima pagina ha il resto e dice quanti ne seguono', () => {
    const last = paginate(items, 2);
    expect(last.items).toEqual([20, 21, 22]);
    expect(last.nextCount).toBe(0);
    expect(paginate(items, 1).nextCount).toBe(3);
  });

  it('una pagina fuori dai limiti torna dentro (i filtri hanno ridotto l’elenco)', () => {
    expect(paginate(items, 9).page).toBe(2);
    expect(paginate(items, -4).page).toBe(0);
    expect(paginate(items, Number.NaN).page).toBe(0);
  });

  it('un elenco di dieci esatti è una pagina; uno vuoto è una pagina vuota', () => {
    expect(paginate(items.slice(0, 10), 0)).toMatchObject({ pageCount: 1, nextCount: 0 });
    expect(paginate([], 0)).toMatchObject({ pageCount: 1, items: [], total: 0 });
  });
});

describe('primo piano e mappa', () => {
  it('gli eventi del primo piano non si ripetono nell’elenco', () => {
    const list = applyEventsQuery(events, NO_EVENTS_QUERY, NOW);
    expect(ids(withoutFeatured(list, [list[1], list[2]]))).toEqual(['mostra', 'sabato', 'lunedi']);
  });

  it('sulla mappa vanno solo gli eventi con posizione e si conta chi non ce l’ha', () => {
    const list = [
      evening('a', '2026-12-05', { coordinates: { lat: 38.12, lng: 13.36 } }),
      evening('b', '2026-12-06'),
      evening('c', '2026-12-07', { coordinates: { lat: Number.NaN, lng: 13 } }),
    ];
    const { pins, withoutPosition } = eventPins(list, 'it');
    expect(pins).toEqual([{ id: 'a', lat: 38.12, lng: 13.36, label: '5 dic', accessibilityLabel: 'a' }]);
    expect(withoutPosition).toBe(2);
  });
});

describe('categorie', () => {
  it('quelle con eventi non finiti, nell’ordine del sito, con quanti ne hanno', () => {
    expect(genreCounts(events, NOW)).toEqual([
      { genre: 'musica', count: 3 },
      { genre: 'arte-cultura', count: 1 },
      { genre: 'teatro-spettacolo', count: 1 },
    ]);
  });

  it('un genere sconosciuto arrivato dal server si ignora', () => {
    expect(knownGenres(['musica', 'nuovo-genere'])).toEqual(['musica']);
  });
});

describe('«fino al»', () => {
  it.each([
    ['2027-01-08T20:00:00+01:00', true],
    ['2027-01-01T20:00:00+01:00', true],
    ['2027-01-11T20:00:00+01:00', true],
    ['2027-01-06T20:00:00+01:00', false],
  ])('in italiano «fino all’» davanti a 1, 8 e 11 (%s)', (iso, expected) => {
    expect(elidesUntil(at(iso))).toBe(expected);
  });
});
