import { addDays, daySpan, featuredEvents, isLongEvent, isSingleSession, listingDays } from '@/features/events/list/featured';

import { makeEvent } from './fixtures/events';

// Martedì 1 dicembre 2026, mezzogiorno a Roma.
const NOW = Date.parse('2026-12-01T12:00:00+01:00');
const at = (iso: string) => Date.parse(iso);
const evening = (id: string, day: string, hour = '21:00', extra = {}) =>
  makeEvent({ id, title: { it: `Serata ${id}` }, startAt: at(`${day}T${hour}:00+01:00`), endAt: at(`${day}T23:30:00+01:00`), ...extra });
const ids = (list: ReturnType<typeof featuredEvents>) => list.map((entry) => entry.event.id);
const options = { min: 3, max: 6, horizonDays: 7 };

describe('giorni di un evento', () => {
  it('addDays attraversa il cambio d’ora senza spostare il giorno', () => {
    expect(addDays('2026-10-24', 2)).toBe('2026-10-26');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('daySpan conta i giorni di calendario a Roma, non le ore', () => {
    expect(daySpan(evening('a', '2026-12-05'))).toBe(0);
    // 23:30 → 00:30 passa la mezzanotte di Roma: due giorni.
    expect(daySpan(makeEvent({ startAt: at('2026-12-05T23:30:00+01:00'), endAt: at('2026-12-06T00:30:00+01:00') }))).toBe(1);
    expect(daySpan(makeEvent({ startAt: at('2026-12-05T10:00:00+01:00'), endAt: at('2026-12-12T10:00:00+01:00') }))).toBe(7);
  });

  it('lungo è più di una settimana di calendario', () => {
    const week = makeEvent({ startAt: at('2026-12-05T10:00:00+01:00'), endAt: at('2026-12-12T20:00:00+01:00') });
    const more = makeEvent({ startAt: at('2026-12-05T10:00:00+01:00'), endAt: at('2026-12-13T09:00:00+01:00') });
    expect(isLongEvent(week)).toBe(false);
    expect(isLongEvent(more)).toBe(true);
  });

  it('una sessione singola sta nel giorno d’inizio; il resto in ogni giorno', () => {
    const night = makeEvent({ startAt: at('2026-12-05T23:00:00+01:00'), endAt: at('2026-12-06T03:00:00+01:00') });
    expect(isSingleSession(night)).toBe(true);
    expect(listingDays(night, '2026-12-01')).toEqual(['2026-12-05']);
    const fair = makeEvent({ startAt: at('2026-11-29T10:00:00+01:00'), endAt: at('2026-12-03T20:00:00+01:00') });
    expect(listingDays(fair, '2026-12-01')).toEqual(['2026-12-01', '2026-12-02', '2026-12-03']);
  });
});

describe('primo piano', () => {
  it('oggi e domani, il più vicino per primo; dopodomani resta fuori se bastano', () => {
    const list = [
      evening('dopodomani', '2026-12-03'),
      evening('domani', '2026-12-02'),
      evening('stasera', '2026-12-01'),
      evening('domani-tardi', '2026-12-02', '23:00'),
    ];
    expect(ids(featuredEvents(list, NOW, { ...options, min: 3 }))).toEqual(['stasera', 'domani', 'domani-tardi']);
  });

  it('con pochi eventi i giorni seguenti riempiono, un giorno intero alla volta, fino a 7 giorni', () => {
    const list = [
      evening('oggi', '2026-12-01'),
      evening('d2a', '2026-12-03'),
      evening('d2b', '2026-12-03', '22:00'),
      evening('d3', '2026-12-04'),
      evening('d8', '2026-12-09'),
    ];
    // min 3: oggi + giorno 3 (due eventi, interi) = 3, si ferma lì.
    expect(ids(featuredEvents(list, NOW, { ...options, min: 2 }))).toEqual(['oggi', 'd2a', 'd2b']);
    // min 5: arriva a d3; d8 è oltre i 7 giorni.
    expect(ids(featuredEvents(list, NOW, { ...options, min: 5 }))).toEqual(['oggi', 'd2a', 'd2b', 'd3']);
  });

  it('mai eventi lunghi più di una settimana, mai finiti', () => {
    const list = [
      makeEvent({ id: 'mostra', startAt: at('2026-11-15T09:00:00+01:00'), endAt: at('2027-01-06T20:00:00+01:00') }),
      makeEvent({ id: 'finito', startAt: at('2026-12-01T09:00:00+01:00'), endAt: at('2026-12-01T10:00:00+01:00') }),
      makeEvent({ id: 'sagra', title: { it: 'Sagra' }, startAt: at('2026-11-29T10:00:00+01:00'), endAt: at('2026-12-04T20:00:00+01:00') }),
    ];
    expect(ids(featuredEvents(list, NOW, options))).toEqual(['sagra']);
  });

  it('il doppione (stesso titolo, stesso giorno) compare una volta', () => {
    const list = [evening('a', '2026-12-02', '21:00', { title: { it: 'Concerto  di Prova' } }), evening('b', '2026-12-02', '21:00', { title: { it: 'concerto di prova' } })];
    expect(ids(featuredEvents(list, NOW, options))).toEqual(['a']);
  });

  it('nel giorno prima le serate con la locandina, poi quelle senza, poi gli eventi aperti più giorni', () => {
    const list = [
      makeEvent({ id: 'aperto', title: { it: 'Aperto' }, startAt: at('2026-11-30T10:00:00+01:00'), endAt: at('2026-12-04T20:00:00+01:00') }),
      evening('senza', '2026-12-01', '18:00'),
      evening('con', '2026-12-01', '22:00', { posterUrl: 'https://example.test/p.jpg' }),
    ];
    expect(ids(featuredEvents(list, NOW, options))).toEqual(['con', 'senza', 'aperto']);
  });

  it('al massimo `max`', () => {
    const list = Array.from({ length: 9 }, (_, i) => evening(`e${i}`, '2026-12-01', `${13 + i}:00`));
    expect(featuredEvents(list, NOW, { ...options, max: 4 })).toHaveLength(4);
  });

  it('senza eventi, niente', () => {
    expect(featuredEvents([], NOW, options)).toEqual([]);
  });
});
