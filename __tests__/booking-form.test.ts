import { buildBookingInput, hasErrors, validateDetails, type BookingValues } from '@/features/booking/logic/form';
import { quoteStay } from '@/features/booking/logic/quote';
import {
  formatTimeInput,
  initialShuttleState,
  invalidTimes,
  isValidTime,
  shuttleTripsFromState,
  tripQuote,
  type ShuttleFormState,
} from '@/features/booking/logic/shuttle';
import type { PropertyDetail } from '@/site/api';

const property: PropertyDetail = {
  id: 'p1',
  title: { it: 'Casa di prova' },
  description: { it: 'desc' },
  zone: 'Palermo',
  basePricePerNight: 100,
  cleaningFee: 20,
  depositPercentage: 30,
  cancellationPolicy: { freeUntilDaysBefore: 15 },
  requiresManualConfirmation: false,
  photos: [],
  amenities: [],
  areaRadiusM: 200,
  seasonalRates: [],
};

const RANGE = { checkIn: '2027-01-11', checkOut: '2027-01-14' }; // lunedì → giovedì

const values: BookingValues = {
  range: RANGE,
  guests: 2,
  name: 'Ada Prova',
  email: 'ada@example.com',
  promo: '',
  shuttle: initialShuttleState,
  consent: true,
};

describe('anteprima indicativa', () => {
  it('senza un soggiorno completo non c’è anteprima', () => {
    expect(quoteStay(property, { checkIn: '2027-01-11', checkOut: '' }, 1)).toBeNull();
  });

  it('notti, pulizie, totale e caparra del 30%', () => {
    expect(quoteStay(property, RANGE, 1)).toEqual({
      lines: [{ nights: 3, rate: 100, amount: 300 }],
      cleaningFee: 20,
      total: 320,
      deposit: 96,
    });
  });

  it('mostra il prezzo barrato quando c’è una promozione e il supplemento per gli ospiti', () => {
    const quote = quoteStay(
      {
        ...property,
        guestSurcharges: { '2': 10 },
        promotions: [{ startDate: '2027-01-01', endDate: '2027-01-31', discountType: 'percentage', discountValue: 10 }],
      },
      RANGE,
      2
    );
    expect(quote?.lines).toEqual([{ nights: 3, rate: 99, originalRate: 110, amount: 297 }]);
    expect(quote?.total).toBe(317);
    expect(quote?.deposit).toBe(95.1);
  });
});

const shuttleOn = (patch: Partial<ShuttleFormState> = {}): ShuttleFormState => ({ ...initialShuttleState, on: true, ...patch });

describe('navetta', () => {
  it.each([
    ['', ''],
    ['1', '1'],
    ['14', '14'],
    ['143', '14:3'],
    ['1430', '14:30'],
    ['14:30', '14:30'],
    ['930', '09:30'],
    ['9', '09'],
    ['0930', '09:30'],
    ['14305', '14:30'],
    ['a1b4', '14'],
  ])('l’orario scritto «%s» diventa «%s»', (raw, expected) => {
    expect(formatTimeInput(raw)).toBe(expected);
  });

  it('cancellare l’ultima cifra non blocca il campo', () => {
    expect(formatTimeInput('14:')).toBe('14');
    expect(formatTimeInput('0')).toBe('0');
  });

  it('riconosce solo orari veri', () => {
    expect(isValidTime('23:59')).toBe(true);
    expect(isValidTime('24:00')).toBe(false);
    expect(isValidTime('14:3')).toBe(false);
    expect(isValidTime('25')).toBe(false);
  });

  it('spenta o tutta «non mi serve»: nessuna corsa', () => {
    expect(shuttleTripsFromState(initialShuttleState)).toBeUndefined();
    expect(
      shuttleTripsFromState(shuttleOn({ arrival: { airport: 'none', time: '' }, departure: { airport: 'none', time: '' } }))
    ).toBeUndefined();
  });

  it('manda le corse scelte; l’orario vuoto diventa null', () => {
    expect(
      shuttleTripsFromState(shuttleOn({ arrival: { airport: 'PMO', time: '23:30' }, departure: { airport: 'TPS', time: '' } }))
    ).toEqual({
      trips: [
        { direction: 'arrival', airport: 'PMO', time: '23:30' },
        { direction: 'departure', airport: 'TPS', time: null },
      ],
    });
  });

  it('segnala gli orari scritti a metà, solo per le corse che si mandano', () => {
    const state = shuttleOn({ arrival: { airport: 'PMO', time: '14:3' }, departure: { airport: 'none', time: '99' } });
    expect(invalidTimes(state)).toEqual(['arrival']);
    expect(invalidTimes({ ...state, on: false })).toEqual([]);
  });

  it('indica il prezzo per corsa sul giorno giusto, «da» senza orario', () => {
    expect(tripQuote('arrival', { airport: 'PMO', time: '' }, RANGE)).toEqual({ price: 40, estimated: true });
    expect(tripQuote('arrival', { airport: 'PMO', time: '23:00' }, RANGE)).toEqual({ price: 50, estimated: false });
    expect(tripQuote('departure', { airport: 'TPS', time: '' }, RANGE)).toEqual({ price: 100, estimated: false });
    // Domenica 17 gennaio: tariffa festiva alla partenza.
    expect(tripQuote('departure', { airport: 'PMO', time: '10:00' }, { checkIn: '2027-01-15', checkOut: '2027-01-17' })).toEqual({
      price: 50,
      estimated: false,
    });
    expect(tripQuote('arrival', { airport: 'none', time: '' }, RANGE)).toBeNull();
    expect(tripQuote('arrival', { airport: 'PMO', time: '' }, { checkIn: '', checkOut: '' })).toBeNull();
  });

  it('un orario a metà non cambia la stima', () => {
    expect(tripQuote('arrival', { airport: 'PMO', time: '23' }, RANGE)).toEqual({ price: 40, estimated: true });
  });
});

describe('campi del modulo', () => {
  it('con dati buoni non ci sono errori', () => {
    expect(hasErrors(validateDetails(values))).toBe(false);
  });

  it('nome vuoto ed email senza punto sono rifiutati (stessa regola del server)', () => {
    const errors = validateDetails({ ...values, name: '   ', email: 'ada@example' });
    expect(errors).toEqual({ name: 'nameRequired', email: 'emailInvalid', times: [] });
    expect(hasErrors(errors)).toBe(true);
  });

  it('gli spazi ai lati dell’email non sono un errore', () => {
    expect(validateDetails({ ...values, email: '  ada@example.com ' }).email).toBeUndefined();
  });

  it('un orario a metà blocca l’invio', () => {
    const errors = validateDetails({ ...values, shuttle: shuttleOn({ arrival: { airport: 'PMO', time: '1' } }) });
    expect(errors.times).toEqual(['arrival']);
    expect(hasErrors(errors)).toBe(true);
  });
});

describe('richiesta per createDirectBooking', () => {
  it('manda sempre gli ospiti e non manda promo e navetta vuote', () => {
    const input = buildBookingInput('p1', { ...values, name: ' Ada Prova ', email: ' ada@example.com ' }, 'fr');
    expect(input).toEqual({
      propertyId: 'p1',
      checkIn: '2027-01-11',
      checkOut: '2027-01-14',
      guestName: 'Ada Prova',
      guestEmail: 'ada@example.com',
      language: 'fr',
      guests: 2,
      promotionCode: undefined,
      shuttle: undefined,
    });
  });

  it('il codice promo si manda com’è scritto, senza spazi ai lati e senza maiuscole forzate', () => {
    expect(buildBookingInput('p1', { ...values, promo: '  Estate-prova ' }, 'it').promotionCode).toBe('Estate-prova');
    expect(buildBookingInput('p1', { ...values, promo: '   ' }, 'it').promotionCode).toBeUndefined();
  });

  it('allega le corse di navetta, senza prezzi', () => {
    const input = buildBookingInput(
      'p1',
      { ...values, shuttle: shuttleOn({ arrival: { airport: 'PMO', time: '14:00' }, departure: { airport: 'none', time: '' } }) },
      'it'
    );
    expect(input.shuttle).toEqual({ trips: [{ direction: 'arrival', airport: 'PMO', time: '14:00' }] });
  });
});
