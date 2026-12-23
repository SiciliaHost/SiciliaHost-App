import { act, fireEvent, render, screen, userEvent, waitFor } from '@testing-library/react-native';

import { ApiError } from '@/api/errors';
import { BookScreen } from '@/features/booking/screens/BookScreen';
import { I18nProvider } from '@/i18n';
import type { PropertyDetail } from '@/site/api';
import { addDays } from '@/site/availability';
import { todayInRome } from '@/site/stay';

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true };
let mockParams: Record<string, string> = { id: 'p1' };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter, useLocalSearchParams: () => mockParams }));

let mockUser: { displayName: string | null; email: string | null } | null = null;
jest.mock('@/auth', () => ({ useAuth: () => ({ user: mockUser, loading: false }) }));

const mockDetail = jest.fn();
const mockAvailability = jest.fn();
const mockCreate = jest.fn();
jest.mock('@/api', () => ({
  ...jest.requireActual('@/api/errors'),
  getPropertyDetail: (id: string) => mockDetail(id),
  getPropertyAvailability: (id: string) => mockAvailability(id),
  createDirectBooking: (input: unknown) => mockCreate(input),
}));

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
  photos: ['https://example.com/foto.jpg'],
  amenities: [],
  areaRadiusM: 200,
  maxGuests: 4,
  seasonalRates: [],
};

const checkIn = addDays(todayInRome(), 40);
const checkOut = addDays(todayInRome(), 43);
const DATED = { id: 'p1', checkIn, checkOut, guests: '2' };

const RESULT = { bookingId: 'b1', status: 'pending_payment', paymentToken: 'tok1', priceBreakdown: {} };

const renderScreen = () =>
  render(
    <I18nProvider deviceTags={['it']}>
      <BookScreen />
    </I18nProvider>
  );

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const press = (name: string | RegExp) => userEvent.press(button(name));
const submitButton = () => screen.queryByRole('button', { name: 'Richiedi la prenotazione' });
const type = (label: string, value: string) => fireEvent.changeText(screen.getByLabelText(label), value);
const acceptTerms = () => userEvent.press(screen.getByRole('checkbox', { name: /Ho letto l'informativa privacy e accetto le condizioni/ }));

async function fillDetails() {
  await type('Nome e cognome', 'Ada Prova');
  await type('Indirizzo email', 'ada@example.com');
  await acceptTerms();
}

async function openReady(params: Record<string, string> = DATED) {
  mockParams = params;
  await renderScreen();
  await screen.findByText('Casa di prova');
}

beforeEach(() => {
  jest.clearAllMocks();
  mockParams = { id: 'p1' };
  mockUser = null;
  mockDetail.mockResolvedValue(property);
  mockAvailability.mockResolvedValue([]);
  mockCreate.mockResolvedValue(RESULT);
});

describe('stati di prenota', () => {
  it('mentre carica mostra lo scheletro, già con il testID della rotta', async () => {
    mockDetail.mockReturnValue(new Promise(() => undefined));
    await renderScreen();
    expect(screen.getByTestId('route:prenota/[id]')).toBeOnTheScreen();
    expect(screen.getByLabelText('Caricamento in corso')).toBeOnTheScreen();
  });

  it('casa inesistente: lo dice e porta alla home', async () => {
    mockDetail.mockResolvedValue(null);
    await renderScreen();
    expect(await screen.findByText('Casa non disponibile')).toBeOnTheScreen();
    expect(screen.getByTestId('route:prenota/[id]')).toBeOnTheScreen();
    await press('Torna alla home');
    expect(mockRouter.replace).toHaveBeenCalledWith('/');
  });

  it('errore tradotto con «Riprova»', async () => {
    mockDetail.mockRejectedValueOnce(new ApiError('network', { message: 'TESTO GREZZO' })).mockResolvedValue(property);
    await renderScreen();
    expect(await screen.findByText('Connessione assente. Controlla la rete e riprova.')).toBeOnTheScreen();
    expect(screen.queryByText(/TESTO GREZZO/)).toBeNull();
    await press('Riprova');
    expect(await screen.findByText('Casa di prova')).toBeOnTheScreen();
  });

  it('se il calendario delle notti occupate non arriva, lo dice e si può ricaricare', async () => {
    mockAvailability.mockRejectedValueOnce(new ApiError('unavailable')).mockResolvedValue([]);
    await openReady();
    expect(screen.getByText(/Non riusciamo a mostrare le notti occupate/)).toBeOnTheScreen();
    await press('Ricarica il calendario');
    await waitFor(() => expect(screen.queryByText(/Non riusciamo a mostrare le notti occupate/)).toBeNull());
  });
});

describe('date e ospiti', () => {
  it('senza date si parte dal calendario; i dati si chiedono a soggiorno scelto', async () => {
    await openReady({ id: 'p1' });
    expect(button('Scegli le date')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Nome e cognome')).toBeNull();
    expect(submitButton()).toBeNull();

    // I giorni si toccano nel calendario: se servono, si passa al mese dopo.
    const tapDay = async (date: string) => {
      for (let month = 0; month < 3 && !screen.queryByTestId(`day-${date}`); month += 1) await press('Mese successivo');
      await userEvent.press(screen.getByTestId(`day-${date}`));
    };
    await tapDay(checkIn);
    expect(screen.queryByLabelText('Nome e cognome')).toBeNull();
    await tapDay(checkOut);

    expect(screen.getByLabelText('Nome e cognome')).toBeOnTheScreen();
    expect(submitButton()).not.toBeNull();
    expect(screen.queryByRole('button', { name: 'Scegli le date' })).toBeNull();
    // Completato il soggiorno il calendario si richiude.
    expect(screen.queryByTestId(`day-${checkOut}`)).toBeNull();
  });

  it('con le date dal link mostra l’anteprima indicativa e la caparra', async () => {
    await openReady();
    expect(screen.getByText(/^3 notti × /)).toBeOnTheScreen();
    expect(screen.getByText('Totale stimato')).toBeOnTheScreen();
    expect(screen.getByText(/^320,00\s€$/)).toBeOnTheScreen();
    expect(screen.getByText('Caparra (30%) da versare all\'host')).toBeOnTheScreen();
    expect(screen.getByText(/^96,00\s€$/)).toBeOnTheScreen();
    expect(screen.getByText(/L'importo definitivo/)).toBeOnTheScreen();
  });

  it('gli ospiti si cambiano entro la capienza', async () => {
    await openReady({ ...DATED, guests: '9' });
    expect(screen.getByText('4 ospiti')).toBeOnTheScreen();
    expect(button('Un ospite in più')).toBeDisabled();
    await press('Un ospite in meno');
    expect(screen.getByText('3 ospiti')).toBeOnTheScreen();
  });

  it('notti occupate: avviso e invio spento', async () => {
    mockAvailability.mockResolvedValue([{ start: addDays(checkIn, 1), end: addDays(checkIn, 2) }]);
    await openReady();
    await acceptTerms();
    expect(screen.getByText(/Alcune notti scelte sono già occupate/)).toBeOnTheScreen();
    expect(submitButton()).toBeDisabled();
    expect(screen.queryByText('Totale stimato')).toBeNull();
  });
});

describe('invio', () => {
  it('serve il consenso; poi manda i dati e va alla caparra', async () => {
    await openReady();
    await type('Nome e cognome', 'Ada Prova');
    await type('Indirizzo email', 'ada@example.com');
    expect(submitButton()).toBeDisabled();
    expect(screen.getByText(/accetta l'informativa privacy/)).toBeOnTheScreen();

    await acceptTerms();
    await press('Richiedi la prenotazione');

    expect(mockCreate).toHaveBeenCalledWith({
      propertyId: 'p1',
      checkIn,
      checkOut,
      guestName: 'Ada Prova',
      guestEmail: 'ada@example.com',
      language: 'it',
      guests: 2,
      promotionCode: undefined,
      shuttle: undefined,
    });
    await waitFor(() =>
      expect(mockRouter.replace).toHaveBeenCalledWith({ pathname: '/pagamento/[bookingId]', params: { bookingId: 'b1', t: 'tok1' } })
    );
    expect(mockRouter.push).not.toHaveBeenCalled();
  });

  it('a conferma manuale va a «richiesta inviata»', async () => {
    mockCreate.mockResolvedValue({ ...RESULT, status: 'awaiting_confirmation', paymentToken: null });
    await openReady();
    await fillDetails();
    await press('Richiedi la prenotazione');
    await waitFor(() => expect(mockRouter.replace).toHaveBeenCalledWith({ pathname: '/prenotazione-inviata', params: {} }));
  });

  it('due tocchi mandano una richiesta sola', async () => {
    let finish!: (value: unknown) => void;
    mockCreate.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    await openReady();
    await fillDetails();
    await press('Richiedi la prenotazione');
    // Durante l'invio il pulsante cambia testo e non risponde.
    expect(button('Invio in corso…')).toBeDisabled();
    await userEvent.press(button('Invio in corso…'));
    expect(mockCreate).toHaveBeenCalledTimes(1);
    await act(async () => finish(RESULT));
  });

  it('nome ed email arrivano dall’account, senza sovrascrivere ciò che si scrive', async () => {
    mockUser = { displayName: 'Ada Prova', email: 'ada@example.com' };
    await openReady();
    expect(screen.getByLabelText('Nome e cognome').props.value).toBe('Ada Prova');
    expect(screen.getByLabelText('Indirizzo email').props.value).toBe('ada@example.com');
    await type('Nome e cognome', '');
    expect(screen.getByLabelText('Nome e cognome').props.value).toBe('');
  });

  it('campi sbagliati: errori sotto i campi e nessuna richiesta', async () => {
    await openReady();
    await type('Indirizzo email', 'ada@example');
    await acceptTerms();
    await press('Richiedi la prenotazione');
    expect(screen.getByText('Scrivi nome e cognome.')).toBeOnTheScreen();
    expect(screen.getByText('Scrivi un indirizzo email valido.')).toBeOnTheScreen();
    expect(screen.getByText('Controlla i campi segnati qui sopra.')).toBeOnTheScreen();
    expect(mockCreate).not.toHaveBeenCalled();
    await type('Nome e cognome', 'Ada Prova');
    expect(screen.queryByText('Scrivi nome e cognome.')).toBeNull();
  });

  it('navetta: corse e orario finiscono nella richiesta', async () => {
    await openReady();
    await fillDetails();
    await userEvent.press(screen.getByRole('switch', { name: /navetta/ }));
    await type('Arrivo (giorno del check-in): Orario del volo (facoltativo)', '2330');
    await userEvent.press(screen.getByRole('radio', { name: 'Partenza (giorno del check-out): Non mi serve' }));
    expect(screen.queryByLabelText('Partenza (giorno del check-out): Orario del volo (facoltativo)')).toBeNull();
    await press('Richiedi la prenotazione');
    expect(mockCreate.mock.calls[0][0].shuttle).toEqual({ trips: [{ direction: 'arrival', airport: 'PMO', time: '23:30' }] });
  });

  it('un orario scritto a metà blocca l’invio', async () => {
    await openReady();
    await fillDetails();
    await userEvent.press(screen.getByRole('switch', { name: /navetta/ }));
    await type('Arrivo (giorno del check-in): Orario del volo (facoltativo)', '2');
    await press('Richiedi la prenotazione');
    expect(screen.getByText(/Scrivi l'orario come 14:30/)).toBeOnTheScreen();
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('i link del consenso aprono privacy e condizioni', async () => {
    await openReady();
    await userEvent.press(screen.getByRole('link', { name: 'informativa privacy' }));
    await userEvent.press(screen.getByRole('link', { name: 'condizioni di prenotazione' }));
    expect(mockRouter.push.mock.calls).toEqual([['/privacy'], ['/termini']]);
  });
});

describe('errori del server', () => {
  async function submitWith(error: ApiError) {
    mockCreate.mockRejectedValue(error);
    await openReady();
    await fillDetails();
    await press('Richiedi la prenotazione');
  }

  it('payment-details: la casa non si prenota online, si può scrivere all’host', async () => {
    await submitWith(new ApiError('payment-details', { message: 'RAW' }));
    expect(await screen.findByText('Al momento questa casa non si può prenotare online.')).toBeOnTheScreen();
    expect(submitButton()).toBeNull();
    await press("Scrivi all'host");
    expect(mockRouter.push).toHaveBeenCalledWith({ pathname: '/messaggi/nuovo', params: { casa: 'p1' } });
  });

  it('not-found: la schermata diventa «casa non disponibile»', async () => {
    await submitWith(new ApiError('not-found'));
    expect(await screen.findByText('Casa non disponibile')).toBeOnTheScreen();
    expect(screen.getByTestId('route:prenota/[id]')).toBeOnTheScreen();
  });

  it('date prese nel frattempo: lo dice, ricarica il calendario e lo riapre', async () => {
    await submitWith(new ApiError('dates-unavailable'));
    expect(await screen.findByText('Le date scelte non sono più disponibili.')).toBeOnTheScreen();
    expect(mockAvailability).toHaveBeenCalledTimes(2);
    expect(screen.getByTestId(`day-${checkIn}`)).toBeOnTheScreen();
  });

  it('codice promo rifiutato: l’errore sta sul campo e sparisce correggendo', async () => {
    mockCreate.mockRejectedValue(new ApiError('promo-invalid'));
    await openReady();
    await fillDetails();
    await press('Hai un codice promo?');
    await type('Codice promo (facoltativo)', 'PROVA');
    await press('Richiedi la prenotazione');
    expect(await screen.findByText('Il codice promozionale non è valido o è scaduto.')).toBeOnTheScreen();
    await type('Codice promo (facoltativo)', '');
    expect(screen.queryByText('Il codice promozionale non è valido o è scaduto.')).toBeNull();
  });

  it('rete assente: messaggio chiaro, avviso sul doppio invio e si può riprovare', async () => {
    await submitWith(new ApiError('network'));
    expect(await screen.findByText('Connessione assente. Controlla la rete e riprova.')).toBeOnTheScreen();
    expect(screen.getByText(/non inviarla di nuovo/)).toBeOnTheScreen();
    mockCreate.mockResolvedValue(RESULT);
    await press('Richiedi la prenotazione');
    await waitFor(() => expect(mockRouter.replace).toHaveBeenCalled());
  });
});
