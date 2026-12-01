import { buildEventList, elidesUntil, genresOf, knownGenres } from '@/features/events/list/eventsModel';
import { NO_EVENT_FILTERS } from '@/site/eventFilters';

import { makeEvent } from './fixtures/events';

const NOW = Date.parse('2026-12-01T12:00:00+01:00');
const at = (iso: string) => Date.parse(iso);
const events = [
  makeEvent({ id: 'finito', startAt: at('2026-11-20T20:00:00+01:00'), endAt: at('2026-11-20T23:00:00+01:00'), genres: ['mercati'] }),
  makeEvent({ id: 'mostra', startAt: at('2026-11-15T09:00:00+01:00'), endAt: at('2027-01-06T20:00:00+01:00'), genres: ['arte-cultura'] }),
  makeEvent({ id: 'concerto', startAt: at('2026-12-10T21:00:00+01:00'), endAt: at('2026-12-10T23:00:00+01:00'), genres: ['musica'] }),
];
const ctx = { nowMs: NOW, locale: 'it' as const, genreLabel: (g: string) => g };

describe('elenco eventi', () => {
  it('toglie i finiti e separa «in corso» da «in arrivo»', () => {
    const list = buildEventList(events, NO_EVENT_FILTERS, ctx);
    expect(list.running.map((e) => e.id)).toEqual(['mostra']);
    expect(list.upcoming.map((e) => e.id)).toEqual(['concerto']);
    expect(list.count).toBe(2);
  });

  it('filtra per genere, periodo e testo', () => {
    expect(buildEventList(events, { ...NO_EVENT_FILTERS, genre: 'musica' }, ctx).count).toBe(1);
    expect(buildEventList(events, { ...NO_EVENT_FILTERS, when: { kind: 'today' } }, ctx).running.map((e) => e.id)).toEqual(['mostra']);
    expect(buildEventList(events, { ...NO_EVENT_FILTERS, query: 'introvabile' }, ctx).count).toBe(0);
  });

  it('i generi proposti sono quelli degli eventi non finiti, nell’ordine del sito', () => {
    expect(genresOf(events, NOW)).toEqual(['musica', 'arte-cultura']);
  });

  it('un genere sconosciuto arrivato dal server si ignora', () => {
    expect(knownGenres(['musica', 'nuovo-genere'])).toEqual(['musica']);
  });

  it.each([
    ['2027-01-08T20:00:00+01:00', true],
    ['2027-01-01T20:00:00+01:00', true],
    ['2027-01-11T20:00:00+01:00', true],
    ['2027-01-06T20:00:00+01:00', false],
  ])('in italiano «fino all’» davanti a 1, 8 e 11 (%s)', (iso, expected) => {
    expect(elidesUntil(at(iso))).toBe(expected);
  });
});
