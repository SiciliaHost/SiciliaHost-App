import { clampGuests, firstParam, parseBookingParams } from '@/features/booking/logic/params';
import {
  MAX_DAYS_AHEAD,
  canEndOn,
  canStartOn,
  isCompleteRange,
  isIsoDate,
  pickStayDay,
  stayProblem,
} from '@/features/booking/logic/stay';
import { addDays } from '@/site/availability';

const TODAY = '2027-03-01';
const EMPTY = { checkIn: '', checkOut: '' };
// Occupate le notti del 10, 11 e 12: il 10 è ancora un check-out valido, il 13 è di nuovo libero.
const BLOCKED = [{ start: '2027-03-10', end: '2027-03-13' }];

describe('parametri di prenota/[id]', () => {
  it('accetta date e ospiti validi', () => {
    expect(parseBookingParams({ checkIn: '2027-03-05', checkOut: '2027-03-08', guests: '3' }, TODAY)).toEqual({
      range: { checkIn: '2027-03-05', checkOut: '2027-03-08' },
      guests: 3,
    });
  });

  it('senza parametri: nessuna data, un ospite', () => {
    expect(parseBookingParams({}, TODAY)).toEqual({ range: EMPTY, guests: 1 });
  });

  it.each([
    ['data inesistente', '2027-02-30', '2027-03-08'],
    ['formato errato', '5/3/2027', '2027-03-08'],
    ['check-in passato', '2027-02-27', '2027-03-08'],
    ['check-out uguale al check-in', '2027-03-08', '2027-03-08'],
    ['check-out prima del check-in', '2027-03-09', '2027-03-08'],
    ['manca il check-out', '2027-03-09', undefined],
  ])('scarta entrambe le date: %s', (_name, checkIn, checkOut) => {
    expect(parseBookingParams({ checkIn, checkOut }, TODAY).range).toEqual(EMPTY);
  });

  it.each([['abc'], ['0'], ['-2'], ['2.5'], ['']])('ospiti «%s» diventano 1', (guests) => {
    expect(parseBookingParams({ guests }, TODAY).guests).toBe(1);
  });

  it('se un parametro è ripetuto vale il primo', () => {
    expect(firstParam(['a', 'b'])).toBe('a');
    expect(firstParam(undefined)).toBe('');
    expect(parseBookingParams({ guests: ['4', '9'] }, TODAY).guests).toBe(4);
  });

  it('limita gli ospiti alla capienza, se la casa la dichiara', () => {
    expect(clampGuests(9, 4)).toBe(4);
    expect(clampGuests(2, 4)).toBe(2);
    expect(clampGuests(9, undefined)).toBe(9);
  });
});

describe('regole delle date', () => {
  it('riconosce solo date vere', () => {
    expect(isIsoDate('2028-02-29')).toBe(true);
    expect(isIsoDate('2027-02-29')).toBe(false);
    expect(isIsoDate('2027-3-1')).toBe(false);
  });

  it('un soggiorno è completo solo con partenza dopo l’arrivo', () => {
    expect(isCompleteRange({ checkIn: '2027-03-05', checkOut: '2027-03-06' })).toBe(true);
    expect(isCompleteRange({ checkIn: '2027-03-05', checkOut: '' })).toBe(false);
    expect(isCompleteRange({ checkIn: '2027-03-05', checkOut: '2027-03-05' })).toBe(false);
  });

  it('si arriva solo in una notte libera, da oggi e non troppo in là', () => {
    expect(canStartOn(TODAY, BLOCKED, TODAY)).toBe(true);
    expect(canStartOn('2027-02-28', BLOCKED, TODAY)).toBe(false);
    expect(canStartOn('2027-03-10', BLOCKED, TODAY)).toBe(false);
    expect(canStartOn('2027-03-13', BLOCKED, TODAY)).toBe(true);
    expect(canStartOn(addDays(TODAY, MAX_DAYS_AHEAD), BLOCKED, TODAY)).toBe(true);
    expect(canStartOn(addDays(TODAY, MAX_DAYS_AHEAD + 1), BLOCKED, TODAY)).toBe(false);
  });

  it('il giorno in cui inizia un blocco è un check-out valido, quelli dopo no', () => {
    const range = { checkIn: '2027-03-08', checkOut: '' };
    expect(canEndOn('2027-03-10', range, BLOCKED)).toBe(true);
    expect(canEndOn('2027-03-11', range, BLOCKED)).toBe(false);
    expect(canEndOn('2027-03-08', range, BLOCKED)).toBe(false);
    expect(canEndOn('2027-03-07', range, BLOCKED)).toBe(false);
  });

  it('al massimo 90 notti', () => {
    const range = { checkIn: '2027-04-01', checkOut: '' };
    expect(canEndOn(addDays('2027-04-01', 90), range, [])).toBe(true);
    expect(canEndOn(addDays('2027-04-01', 91), range, [])).toBe(false);
  });

  it('con un soggiorno già completo non si sta scegliendo la partenza', () => {
    expect(canEndOn('2027-03-09', { checkIn: '2027-03-05', checkOut: '2027-03-07' }, [])).toBe(false);
  });

  it('primo tocco arrivo, secondo partenza, terzo ricomincia', () => {
    const first = pickStayDay(EMPTY, '2027-03-05', BLOCKED, TODAY);
    expect(first).toEqual({ checkIn: '2027-03-05', checkOut: '' });
    const second = pickStayDay(first, '2027-03-08', BLOCKED, TODAY);
    expect(second).toEqual({ checkIn: '2027-03-05', checkOut: '2027-03-08' });
    expect(pickStayDay(second, '2027-03-20', BLOCKED, TODAY)).toEqual({ checkIn: '2027-03-20', checkOut: '' });
  });

  it('un giorno prima dell’arrivo diventa il nuovo arrivo', () => {
    expect(pickStayDay({ checkIn: '2027-03-08', checkOut: '' }, '2027-03-05', BLOCKED, TODAY)).toEqual({
      checkIn: '2027-03-05',
      checkOut: '',
    });
  });

  it('oltre un blocco il tocco non completa il soggiorno: ricomincia da lì', () => {
    expect(pickStayDay({ checkIn: '2027-03-08', checkOut: '' }, '2027-03-15', BLOCKED, TODAY)).toEqual({
      checkIn: '2027-03-15',
      checkOut: '',
    });
  });

  it('un tocco non ammesso non cambia nulla', () => {
    const range = { checkIn: '2027-03-08', checkOut: '' };
    expect(pickStayDay(range, '2027-03-11', BLOCKED, TODAY)).toBe(range);
    expect(pickStayDay(EMPTY, '2027-02-20', BLOCKED, TODAY)).toBe(EMPTY);
  });

  it.each([
    ['past', '2027-02-28', '2027-03-03'],
    ['tooFar', addDays(TODAY, MAX_DAYS_AHEAD + 1), addDays(TODAY, MAX_DAYS_AHEAD + 3)],
    ['tooLong', '2027-04-01', addDays('2027-04-01', 91)],
    ['taken', '2027-03-09', '2027-03-11'],
    [null, '2027-03-08', '2027-03-10'],
    [null, '2027-03-13', '2027-03-15'],
  ] as const)('problema del soggiorno: %s (%s → %s)', (expected, checkIn, checkOut) => {
    expect(stayProblem({ checkIn, checkOut }, BLOCKED, TODAY)).toBe(expected);
  });

  it('senza soggiorno completo non c’è nessun problema da segnalare', () => {
    expect(stayProblem(EMPTY, BLOCKED, TODAY)).toBeNull();
  });
});
