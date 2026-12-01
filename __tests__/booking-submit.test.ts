import { createTranslator } from 'use-intl';

import { API_ERROR_KEYS, ApiError } from '@/api/errors';
import { amountForCopy, depositView, ibanForCopy, ibanForDisplay, safePaymentUrl } from '@/features/booking/logic/deposit';
import { destinationAfterBooking, submitProblem, type SubmitTarget } from '@/features/booking/logic/submit';
import { getMessages } from '@/i18n/messages';
import { APP_LANGUAGES } from '@/i18n/languages';
import type { CreateBookingResult, DepositPaymentData } from '@/site/firebaseTypes';

const translate = (language: 'it' | 'en' | 'fr' | 'pl', key: string) =>
  (createTranslator({ locale: language, messages: getMessages(language) as never }) as unknown as (k: string) => string)(key);

describe('errori dell’invio', () => {
  const TARGETS: Partial<Record<(typeof API_ERROR_KEYS)[number], SubmitTarget>> = {
    'dates-unavailable': 'dates',
    'promo-invalid': 'promo',
    'too-many-guests': 'guests',
    'payment-details': 'unbookable',
    'not-found': 'gone',
  };

  it.each(API_ERROR_KEYS)('%s va nel punto giusto, con un testo che esiste', (key) => {
    const problem = submitProblem(new ApiError(key, { message: 'testo grezzo del server' }));
    expect(problem.target).toBe(TARGETS[key] ?? 'form');
    for (const language of APP_LANGUAGES) {
      const text = translate(language, problem.messageKey);
      // Una chiave mancante tornerebbe com'è («app.core.…»).
      expect(text).not.toMatch(/app.(core|booking)./);
      expect(text).not.toContain('testo grezzo');
    }
  });

  it('un errore qualunque è generico', () => {
    expect(submitProblem(new Error('boom'))).toEqual({ target: 'form', messageKey: 'app.core.errors.generic', maybeSent: false });
  });

  it.each([
    ['network', true],
    ['timeout', true],
    ['rate-limited', false],
    ['generic', false],
  ] as const)('%s: la richiesta potrebbe essere arrivata? %s', (key, maybeSent) => {
    expect(submitProblem(new ApiError(key)).maybeSent).toBe(maybeSent);
  });

  it('il server che non risponde al metodo dà «payment-details» dal motivo', () => {
    const error = { code: 'functions/failed-precondition', message: 'This property cannot be booked online at the moment', details: { reason: 'payment-details' } };
    expect(submitProblem(error).target).toBe('unbookable');
  });
});

const result = (patch: Partial<CreateBookingResult>): CreateBookingResult => ({
  bookingId: 'b1',
  status: 'pending_payment',
  paymentToken: 'tok/ en+1',
  priceBreakdown: { nights: 3, nightlySubtotal: 300, cleaningFee: 20, discount: 0, total: 320, depositAmount: 96, balanceDueOnSite: 224 },
  ...patch,
});

describe('dopo l’invio', () => {
  it('con la caparra si va alla pagina di pagamento, col token come parametro', () => {
    expect(destinationAfterBooking(result({}))).toEqual({
      pathname: '/pagamento/[bookingId]',
      params: { bookingId: 'b1', t: 'tok/ en+1' },
    });
  });

  it('a conferma manuale si va a «richiesta inviata»', () => {
    expect(destinationAfterBooking(result({ status: 'awaiting_confirmation', paymentToken: null }))).toEqual({
      pathname: '/prenotazione-inviata',
      params: {},
    });
  });

  it('caparra senza token: «richiesta inviata» con l’invito a leggere l’email', () => {
    expect(destinationAfterBooking(result({ paymentToken: null }))).toEqual({
      pathname: '/prenotazione-inviata',
      params: { email: '1' },
    });
  });
});

const IBAN = 'IT00 X000 0000 0000 0000 0000 000';

const deposit = (patch: Partial<DepositPaymentData> = {}): DepositPaymentData => ({
  status: 'pending_payment',
  propertyName: { it: 'Casa di prova' },
  checkIn: '2027-01-11',
  checkOut: '2027-01-14',
  guests: 2,
  total: 320,
  depositAmount: 96,
  depositPercent: 30,
  freeCancellationDays: 15,
  depositDueAt: Date.UTC(2027, 0, 5, 10, 0),
  shuttle: null,
  instructions: {
    amount: 96,
    reference: 'Caparra prova B1',
    bank: { accountHolder: 'Ada Prova', iban: IBAN, bic: null, bankName: null },
    paypalMeUrl: null,
  },
  ...patch,
});

describe('pagina della caparra', () => {
  it('in attesa della caparra mostra le istruzioni', () => {
    const view = depositView(deposit());
    expect(view.kind).toBe('instructions');
    expect(view.kind === 'instructions' && view.instructions.reference).toBe('Caparra prova B1');
  });

  it.each([
    ['confirmed', 'confirmed'],
    ['awaiting_confirmation', 'awaitingHost'],
    ['cancelled', 'closed'],
    ['conflict', 'closed'],
  ] as const)('stato %s → %s', (status, kind) => {
    expect(depositView(deposit({ status, instructions: null })).kind).toBe(kind);
  });

  it('in attesa ma senza istruzioni: non attiva (come sul sito)', () => {
    expect(depositView(deposit({ instructions: null })).kind).toBe('closed');
  });

  it('uno stato diverso non mostra mai l’IBAN, anche se arrivasse', () => {
    expect(depositView(deposit({ status: 'cancelled' })).kind).toBe('closed');
  });

  it('IBAN: si mostra a gruppi di quattro e si copia senza spazi', () => {
    expect(ibanForCopy(IBAN)).toBe('IT00X0000000000000000000000');
    expect(ibanForDisplay('IT00X0000000000000000000000')).toBe('IT00 X000 0000 0000 0000 0000 000');
    expect(ibanForDisplay(IBAN)).toBe('IT00 X000 0000 0000 0000 0000 000');
  });

  it('importo copiato con due decimali', () => {
    expect(amountForCopy(96)).toBe('96.00');
    expect(amountForCopy(95.1)).toBe('95.10');
  });

  it.each([
    ['https://paypal.me/prova/96EUR', 'https://paypal.me/prova/96EUR'],
    ['HTTPS://PayPal.me/prova', 'HTTPS://PayPal.me/prova'],
    ['http://paypal.me/prova', null],
    ['javascript:alert(1)', null],
    ['siciliahost://pagamento/x', null],
    [' ', null],
    [null, null],
  ])('link di pagamento «%s» → %s', (url, expected) => {
    expect(safePaymentUrl(url)).toBe(expected);
  });
});
