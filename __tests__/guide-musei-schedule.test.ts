import { addDays, easterSunday, inSeason, isFirstSunday, isPublicHoliday, needsTimetableRequest, weekdayOf } from '@/features/guide/worlds/musei/calendar';
import { MUSEUM_BY_ID } from '@/features/guide/worlds/musei/data';
import { nextSlot, placeStatus, resolveDay, weekTable } from '@/features/guide/worlds/musei/schedule';

// Orari sempre in ora di Roma: l'istante si scrive con l'offset di Roma di quel giorno.
const at = (iso: string) => new Date(iso);
const place = (id: string) => MUSEUM_BY_ID[id].schedule;

describe('calendario', () => {
  it('Pasqua cade nei giorni giusti', () => {
    expect(easterSunday(2026)).toBe('2026-04-05');
    expect(easterSunday(2027)).toBe('2027-03-28');
    expect(easterSunday(2028)).toBe('2028-04-16');
  });

  it('la prima domenica di dicembre 2026 è il 6', () => {
    expect(weekdayOf('2026-12-06')).toBe('sun');
    expect(isFirstSunday('2026-12-06')).toBe(true);
    expect(isFirstSunday('2026-12-13')).toBe(false);
    expect(isFirstSunday('2026-12-07')).toBe(false);
  });

  it('i giorni «chiedi l’orario» sono i cinque del Comune', () => {
    expect(['2026-01-01', '2026-04-05', '2026-05-01', '2026-08-15', '2026-12-25'].every(needsTimetableRequest)).toBe(true);
    expect(needsTimetableRequest('2026-12-08')).toBe(false);
    expect(isPublicHoliday('2026-12-08')).toBe(true);
    expect(isPublicHoliday('2026-04-06')).toBe(true); // Lunedì dell'Angelo
    expect(isPublicHoliday('2026-12-09')).toBe(false);
  });

  it('le stagioni passano il capodanno e comprendono il 29 febbraio', () => {
    expect(inSeason('2026-12-31', '11-01', '02-29')).toBe(true);
    expect(inSeason('2028-02-29', '11-01', '02-29')).toBe(true);
    expect(inSeason('2026-03-01', '11-01', '02-29')).toBe(false);
    expect(addDays('2026-10-24', 3)).toBe('2026-10-27');
  });
});

describe('stato di un luogo, ora di Roma', () => {
  it('Palazzo dei Normanni: il martedì è aperto; l’orario è l’ultimo ingresso', () => {
    const status = placeStatus(place('palazzo-normanni'), at('2026-12-01T10:00:00+01:00'));
    expect(status).toEqual({ state: 'open', until: '16:30', untilIsLastEntry: true });
  });

  it('Teatro Massimo d’inverno: dopo l’ultimo ingresso non è «aperto»', () => {
    const teatro = place('teatro-massimo');
    expect(placeStatus(teatro, at('2026-12-01T17:19:00+01:00'))).toEqual({ state: 'open', until: '18:00', lastEntry: '17:20' });
    expect(placeStatus(teatro, at('2026-12-01T17:20:00+01:00'))).toEqual({ state: 'last-entry-passed', closesAt: '18:00' });
    expect(placeStatus(teatro, at('2026-12-01T18:00:00+01:00')).state).toBe('closed');
  });

  it('Teatro Massimo d’estate chiude alle 19:00 (ora legale)', () => {
    expect(placeStatus(place('teatro-massimo'), at('2026-07-14T18:19:00+02:00'))).toEqual({ state: 'open', until: '19:00', lastEntry: '18:20' });
  });

  it('il cambio d’ora non sposta le fasce: ultima domenica di marzo e di ottobre 2026', () => {
    const teatro = place('teatro-massimo');
    // 29 marzo 2026: alle 3:00 si passa all'ora legale. Il 28 è ancora inverno (18:00), il 29 sera è estate? No: stagioni a date fisse (1 aprile).
    expect(placeStatus(teatro, at('2026-03-28T17:30:00+01:00')).state).toBe('last-entry-passed');
    expect(placeStatus(teatro, at('2026-03-29T17:30:00+02:00')).state).toBe('last-entry-passed');
    expect(placeStatus(teatro, at('2026-04-01T17:30:00+02:00')).state).toBe('open');
    // 25 ottobre 2026: alle 3:00 si torna all'ora solare. Le 17:30 di quel giorno sono ancora «estate» (fino al 31).
    expect(placeStatus(teatro, at('2026-10-24T17:30:00+02:00')).state).toBe('open');
    expect(placeStatus(teatro, at('2026-10-25T17:30:00+01:00')).state).toBe('open');
    expect(placeStatus(teatro, at('2026-11-01T17:30:00+01:00')).state).toBe('last-entry-passed');
  });

  it('Cappella e Palazzo: domenica e festivi infrasettimanali valgono le fasce della domenica', () => {
    const palazzo = place('palazzo-normanni');
    expect(placeStatus(palazzo, at('2026-12-06T12:00:00+01:00')).state).toBe('open'); // domenica
    expect(placeStatus(palazzo, at('2026-12-06T13:00:00+01:00')).state).toBe('closed');
    // Martedì 8 dicembre (Immacolata): orario della domenica, quindi alle 13:00 è chiuso anche se un martedì normale sarebbe aperto.
    expect(placeStatus(palazzo, at('2026-12-08T13:00:00+01:00')).state).toBe('closed');
    expect(placeStatus(palazzo, at('2026-12-08T11:00:00+01:00')).state).toBe('open');
    expect(placeStatus(palazzo, at('2026-12-15T13:00:00+01:00')).state).toBe('open');
  });

  it('Natale e Capodanno: il Palazzo è chiuso (sito della Fondazione), gli altri luoghi chiedono di verificare', () => {
    expect(placeStatus(place('palazzo-normanni'), at('2026-12-25T10:00:00+01:00')).state).toBe('closed');
    expect(placeStatus(place('abatellis'), at('2026-12-25T10:00:00+01:00'))).toEqual({ state: 'verify', reason: 'holiday' });
    expect(placeStatus(place('teatro-massimo'), at('2026-04-05T10:00:00+02:00'))).toEqual({ state: 'verify', reason: 'holiday' });
  });

  it('il lunedì i musei regionali sono chiusi e la prossima apertura è martedì', () => {
    const status = placeStatus(place('abatellis'), at('2026-12-07T11:00:00+01:00'));
    expect(status).toEqual({ state: 'closed', next: { daysAhead: 1, date: '2026-12-08', weekday: 'tue', time: '09:00' } });
  });

  it('prima domenica del mese: la Palazzina Cinese apre solo allora, 9–13', () => {
    const cinese = place('palazzina-cinese');
    expect(placeStatus(cinese, at('2026-12-06T10:00:00+01:00'))).toEqual({ state: 'open', until: '13:00' });
    expect(placeStatus(cinese, at('2026-12-13T10:00:00+01:00')).state).toBe('closed');
    expect(placeStatus(cinese, at('2026-12-13T10:00:00+01:00'))).toMatchObject({ next: { weekday: 'tue', time: '09:00' } });
  });

  it('Quattro Canti e Ponte dell’Ammiraglio sono sempre visitabili', () => {
    expect(placeStatus(place('quattro-canti'), at('2026-12-01T03:00:00+01:00'))).toEqual({ state: 'always' });
    expect(placeStatus(place('ponte-ammiraglio'), at('2026-12-25T03:00:00+01:00'))).toEqual({ state: 'always' });
  });

  it('San Cataldo: orario di novembre–febbraio, e il 29 febbraio non è «da verificare»', () => {
    expect(placeStatus(place('san-cataldo'), at('2026-12-01T09:30:00+01:00')).state).toBe('open');
    expect(placeStatus(place('san-cataldo'), at('2026-07-01T09:30:00+02:00')).state).toBe('closed');
    expect(resolveDay(place('san-cataldo'), '2028-02-29').kind).toBe('slots');
  });

  it('Cattedrale: pausa di pranzo della domenica, e area monumentale con orario d’inverno', () => {
    const cattedrale = MUSEUM_BY_ID.cattedrale;
    expect(placeStatus(cattedrale.schedule, at('2026-12-06T14:00:00+01:00')).state).toBe('closed');
    expect(placeStatus(cattedrale.schedule, at('2026-12-06T16:30:00+01:00')).state).toBe('open');
    const area = cattedrale.areas![0].schedule;
    expect(placeStatus(area, at('2026-12-01T14:00:00+01:00')).state).toBe('closed'); // lun–ven 9:30–14:00 in inverno
    expect(placeStatus(area, at('2026-12-01T13:59:00+01:00')).state).toBe('open');
    expect(placeStatus(area, at('2026-12-05T15:00:00+01:00')).state).toBe('open'); // sabato fino alle 17:30
  });

  it('Orto botanico: chiude alle 17 d’inverno e settembre è «da verificare» (la fonte non dà l’orario)', () => {
    const orto = place('orto-botanico');
    expect(placeStatus(orto, at('2026-12-01T16:30:00+01:00'))).toEqual({ state: 'last-entry-passed', closesAt: '17:00' });
    expect(placeStatus(orto, at('2026-12-01T15:59:00+01:00'))).toEqual({ state: 'open', until: '17:00', lastEntry: '16:00' });
    expect(placeStatus(orto, at('2026-12-06T09:30:00+01:00')).state).toBe('closed'); // domenica apre alle 10
    expect(placeStatus(orto, at('2026-09-15T11:00:00+02:00'))).toEqual({ state: 'verify', reason: 'season' });
  });

  it('la prossima apertura salta un giorno «da verificare» con orario nullo', () => {
    const next = nextSlot(place('abatellis'), '2026-12-24', 19 * 60);
    expect(next).toEqual({ daysAhead: 1, date: '2026-12-25', weekday: 'fri', time: null });
  });

  it('tabella della settimana: lunedì chiuso per Abatellis', () => {
    const table = weekTable(place('abatellis'), '2026-12-02');
    expect(table.map((row) => row.date)[0]).toBe('2026-11-30');
    expect(table[0].slots).toEqual([]);
    expect(table[1].slots).toEqual([{ from: '09:00', to: '19:00' }]);
  });
});
