// Area A: il calendario condiviso fra ricerca e disponibilità della casa.
import { dayState, lastSelectableDate, monthOf, nightlyPrice, reconcileDates } from '@/features/explore/calendar';
import { monthIndex } from '@/site/dateRange';

import { makeProperty } from './explore-fixtures';

const TODAY = '2026-12-01';
// Occupate le notti del 10, 11 e 12 dicembre (check-out il 13) e quella del 20.
const BLOCKED = [
  { start: '2026-12-10', end: '2026-12-13' },
  { start: '2026-12-20', end: '2026-12-21' },
];
const empty = { today: TODAY, checkIn: '', checkOut: '', blocked: BLOCKED };

describe('mesi', () => {
  it('monthOf è l’inverso di monthIndex', () => {
    expect(monthOf(monthIndex('2026-12-15'))).toEqual({ year: 2026, month: 11 });
    expect(monthOf(monthIndex('2027-01-01'))).toEqual({ year: 2027, month: 0 });
  });

  it('si sceglie fino all’ultimo giorno del dodicesimo mese', () => {
    expect(lastSelectableDate(TODAY)).toBe('2027-11-30');
  });
});

describe('dayState', () => {
  it('il passato e le notti occupate non si scelgono come arrivo', () => {
    expect(dayState('2026-11-30', empty)).toMatchObject({ past: true, disabled: true });
    expect(dayState('2026-12-10', empty)).toMatchObject({ taken: true, disabled: true });
    expect(dayState('2026-12-13', empty)).toMatchObject({ taken: false, disabled: false });
    expect(dayState(TODAY, empty)).toMatchObject({ past: false, disabled: false });
  });

  it('oltre il dodicesimo mese non si va', () => {
    expect(dayState('2027-12-01', empty).disabled).toBe(true);
  });

  it('scelto l’arrivo, la prima notte occupata successiva è una partenza valida e le seguenti no', () => {
    const picking = { ...empty, checkIn: '2026-12-08' };
    expect(dayState('2026-12-09', picking).disabled).toBe(false);
    expect(dayState('2026-12-10', picking)).toMatchObject({ disabled: false, checkOutOnly: true, taken: false });
    expect(dayState('2026-12-11', picking).disabled).toBe(true);
    // Dopo il limite anche i giorni liberi: la notte occupata sta in mezzo.
    expect(dayState('2026-12-15', picking).disabled).toBe(true);
  });

  it('scegliendo la partenza, un giorno libero precedente sposta l’arrivo', () => {
    expect(dayState('2026-12-05', { ...empty, checkIn: '2026-12-08' }).disabled).toBe(false);
  });

  it('segna estremi e notti in mezzo', () => {
    const chosen = { ...empty, checkIn: '2026-12-14', checkOut: '2026-12-17' };
    expect(dayState('2026-12-14', chosen).selected).toBe('start');
    expect(dayState('2026-12-17', chosen).selected).toBe('end');
    expect(dayState('2026-12-15', chosen)).toMatchObject({ inRange: true, selected: null });
    expect(dayState('2026-12-18', chosen).inRange).toBe(false);
  });
});

describe('prezzo di una notte', () => {
  const house = makeProperty({
    basePricePerNight: 80,
    seasonalRates: [{ startDate: '2026-12-24', endDate: '2026-12-26', pricePerNight: 120 }],
    guestSurcharges: { '3': 15 },
    promotions: [{ startDate: '2026-12-26', endDate: '2026-12-26', discountType: 'fixed', discountValue: 10 }],
  });

  it('base, stagione, extra ospiti e promozione', () => {
    expect(nightlyPrice('2026-12-23', house)).toBe(80);
    expect(nightlyPrice('2026-12-24', house)).toBe(120);
    expect(nightlyPrice('2026-12-24', house, 3)).toBe(135);
    expect(nightlyPrice('2026-12-26', house, 3)).toBe(125);
  });
});

describe('reconcileDates', () => {
  it('tiene le date libere, anche con la partenza la mattina di un arrivo altrui', () => {
    const stay = { checkIn: '2026-12-07', checkOut: '2026-12-10', guests: 2 };
    expect(reconcileDates(stay, BLOCKED)).toBe(stay);
  });

  it('toglie le date che toccano una notte occupata e conserva gli ospiti', () => {
    expect(reconcileDates({ checkIn: '2026-12-09', checkOut: '2026-12-11', guests: 2 }, BLOCKED)).toEqual({ guests: 2 });
  });

  it('toglie anche il solo arrivo su una notte occupata', () => {
    expect(reconcileDates({ checkIn: '2026-12-11' }, BLOCKED)).toEqual({});
    expect(reconcileDates({ checkIn: '2026-12-13' }, BLOCKED)).toEqual({ checkIn: '2026-12-13' });
  });
});
