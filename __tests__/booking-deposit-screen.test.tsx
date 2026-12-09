import * as Clipboard from 'expo-clipboard';
import { act, render, screen, userEvent, waitFor } from '@testing-library/react-native';
import { Linking } from 'react-native';

import { ApiError } from '@/api/errors';
import { DepositScreen } from '@/features/booking/screens/DepositScreen';
import { RequestSentScreen } from '@/features/booking/screens/RequestSentScreen';
import { I18nProvider } from '@/i18n';
import type { DepositPaymentData } from '@/site/firebaseTypes';

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true };
let mockParams: Record<string, string> = {};
jest.mock('expo-router', () => ({ useRouter: () => mockRouter, useLocalSearchParams: () => mockParams }));

const mockDeposit = jest.fn();
jest.mock('@/api', () => ({
  ...jest.requireActual('@/api/errors'),
  getDepositPayment: (id: string, token: string) => mockDeposit(id, token),
}));

jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(async () => true) }));

const IBAN = 'IT00X0000000000000000000000';

const data = (patch: Partial<DepositPaymentData> = {}): DepositPaymentData => ({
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
    paypalMeUrl: 'https://paypal.me/prova/96EUR',
  },
  ...patch,
});

const withInstructions = (patch: Partial<NonNullable<DepositPaymentData['instructions']>>) =>
  data({ instructions: { ...data().instructions!, ...patch } });

const renderDeposit = () =>
  render(
    <I18nProvider deviceTags={['it']}>
      <DepositScreen />
    </I18nProvider>
  );

const button = (name: string | RegExp) => screen.getByRole('button', { name });

beforeEach(() => {
  jest.clearAllMocks();
  mockParams = { bookingId: 'b1', t: 'tok1' };
  mockDeposit.mockResolvedValue(data());
  jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
});

describe('pagamento della caparra', () => {
  it('mentre carica ha già il testID della rotta', async () => {
    mockDeposit.mockReturnValue(new Promise(() => undefined));
    await renderDeposit();
    expect(screen.getByTestId('route:pagamento/[bookingId]')).toBeOnTheScreen();
    expect(screen.getByLabelText('Caricamento in corso')).toBeOnTheScreen();
  });

  it('senza token: link non valido, senza chiamare il server', async () => {
    mockParams = { bookingId: 'b1' };
    await renderDeposit();
    expect(screen.getByText('Link non valido')).toBeOnTheScreen();
    expect(screen.getByTestId('route:pagamento/[bookingId]')).toBeOnTheScreen();
    expect(mockDeposit).not.toHaveBeenCalled();
    await userEvent.press(button('Torna alla home'));
    expect(mockRouter.replace).toHaveBeenCalledWith('/');
  });

  it('token sbagliato (not-found): link non valido', async () => {
    mockDeposit.mockRejectedValue(new ApiError('not-found'));
    await renderDeposit();
    expect(await screen.findByText('Link non valido')).toBeOnTheScreen();
  });

  it('errore: messaggio tradotto e «Riprova»', async () => {
    mockDeposit.mockRejectedValueOnce(new ApiError('unavailable', { message: 'TESTO GREZZO' })).mockResolvedValue(data());
    await renderDeposit();
    expect(await screen.findByText(/non è disponibile in questo momento/)).toBeOnTheScreen();
    expect(screen.queryByText(/TESTO GREZZO/)).toBeNull();
    await userEvent.press(button('Riprova'));
    expect(await screen.findByText("Versa la caparra all'host")).toBeOnTheScreen();
  });

  it('mostra importo, scadenza e istruzioni; l’app non incassa nulla', async () => {
    await renderDeposit();
    expect(await screen.findByText("Versa la caparra all'host")).toBeOnTheScreen();
    expect(screen.getByText(/^96,00\s€$/)).toBeOnTheScreen();
    expect(screen.getByText(/^320,00\s€$/)).toBeOnTheScreen();
    expect(screen.getByText(/Da versare entro il/)).toBeOnTheScreen();
    expect(screen.getByText('IT00 X000 0000 0000 0000 0000 000')).toBeOnTheScreen();
    expect(screen.getByText('Caparra prova B1')).toBeOnTheScreen();
    expect(screen.getByText('Ada Prova')).toBeOnTheScreen();
    expect(screen.getByText(/SiciliaHost non incassa nulla/)).toBeOnTheScreen();
  });

  it('copia l’IBAN senza spazi e lo dice', async () => {
    await renderDeposit();
    await screen.findByText("Versa la caparra all'host");
    await userEvent.press(screen.getAllByRole('button', { name: 'Copia' })[1]);
    expect(Clipboard.setStringAsync).toHaveBeenCalledWith(IBAN);
    expect(await screen.findByRole('button', { name: 'Copiato' })).toBeOnTheScreen();
  });

  it('copia importo con due decimali e causale', async () => {
    await renderDeposit();
    await screen.findByText("Versa la caparra all'host");
    const copies = screen.getAllByRole('button', { name: 'Copia' });
    // Intestatario, IBAN, importo, causale.
    await userEvent.press(copies[2]);
    await userEvent.press(copies[3]);
    expect((Clipboard.setStringAsync as jest.Mock).mock.calls.map(([value]) => value)).toEqual(['96.00', 'Caparra prova B1']);
  });

  it('se la copia non riesce lo dice', async () => {
    (Clipboard.setStringAsync as jest.Mock).mockRejectedValueOnce(new Error('no'));
    await renderDeposit();
    await screen.findByText("Versa la caparra all'host");
    await userEvent.press(screen.getAllByRole('button', { name: 'Copia' })[0]);
    expect(await screen.findByText(/Non riusciamo a copiare/)).toBeOnTheScreen();
  });

  it('PayPal.me si apre nel browser, dentro l’app non si paga', async () => {
    await renderDeposit();
    await screen.findByText("Versa la caparra all'host");
    await userEvent.press(button(/Paga .* con PayPal/));
    expect(Linking.openURL).toHaveBeenCalledWith('https://paypal.me/prova/96EUR');
  });

  it('un link PayPal che non è https non si mostra né si apre', async () => {
    mockDeposit.mockResolvedValue(withInstructions({ paypalMeUrl: 'javascript:alert(1)' }));
    await renderDeposit();
    await screen.findByText("Versa la caparra all'host");
    expect(screen.queryByRole('button', { name: /PayPal/ })).toBeNull();
    expect(Linking.openURL).not.toHaveBeenCalled();
  });

  it('se il browser non si apre lo dice', async () => {
    (Linking.openURL as jest.Mock).mockRejectedValueOnce(new Error('no'));
    await renderDeposit();
    await screen.findByText("Versa la caparra all'host");
    await userEvent.press(button(/Paga .* con PayPal/));
    expect(await screen.findByText(/Non riusciamo ad aprire PayPal/)).toBeOnTheScreen();
  });

  it('solo bonifico: «Copia l’IBAN» è l’invito della pagina', async () => {
    mockDeposit.mockResolvedValue(withInstructions({ paypalMeUrl: null }));
    await renderDeposit();
    await screen.findByText("Versa la caparra all'host");
    await userEvent.press(button("Copia l'IBAN"));
    expect(Clipboard.setStringAsync).toHaveBeenCalledWith(IBAN);
    expect(screen.getAllByRole('button', { name: 'Copia' })).toHaveLength(3);
  });

  it('solo PayPal: niente sezione bonifico', async () => {
    mockDeposit.mockResolvedValue(withInstructions({ bank: null }));
    await renderDeposit();
    await screen.findByText("Versa la caparra all'host");
    expect(screen.queryByText('Bonifico bancario')).toBeNull();
    expect(button(/Paga .* con PayPal/)).toBeOnTheScreen();
  });

  it('con la navetta chiesta la riassume, senza metterla nella caparra', async () => {
    mockDeposit.mockResolvedValue(
      data({ shuttle: { trips: [{ direction: 'arrival', airport: 'PMO', time: '23:30', price: 50, estimated: false }] } })
    );
    await renderDeposit();
    expect(await screen.findByText('Navetta richiesta')).toBeOnTheScreen();
    expect(screen.getByText(/Aeroporto di Palermo/)).toBeOnTheScreen();
  });

  it.each([
    ['confirmed', 'Prenotazione confermata', 'Vai ai miei soggiorni'],
    ['awaiting_confirmation', 'Richiesta in attesa dell\'host', 'Torna alla home'],
    ['cancelled', 'Prenotazione non attiva', 'Torna alla home'],
    ['conflict', 'Prenotazione non attiva', 'Torna alla home'],
  ] as const)('stato %s: nessuna istruzione di pagamento', async (status, title, action) => {
    mockDeposit.mockResolvedValue(data({ status, instructions: null }));
    await renderDeposit();
    expect(await screen.findByText(title)).toBeOnTheScreen();
    expect(screen.queryByText('IT00 X000 0000 0000 0000 0000 000')).toBeNull();
    expect(button(action)).toBeOnTheScreen();
  });

  it('aggiornare: se non riesce, i dati restano e lo dice', async () => {
    mockDeposit.mockResolvedValueOnce(data()).mockRejectedValueOnce(new ApiError('network'));
    await renderDeposit();
    await screen.findByText("Versa la caparra all'host");
    const scroll = screen.getByTestId('screen-scroll');
    await act(async () => {
      scroll.props.refreshControl.props.onRefresh();
    });
    expect(await screen.findByText(/Aggiornamento non riuscito/)).toBeOnTheScreen();
    expect(screen.getByText("Versa la caparra all'host")).toBeOnTheScreen();
    await waitFor(() => expect(mockDeposit).toHaveBeenCalledTimes(2));
  });
});

describe('prenotazione inviata', () => {
  const renderSent = () =>
    render(
      <I18nProvider deviceTags={['it']}>
        <RequestSentScreen />
      </I18nProvider>
    );

  it('dice che la richiesta aspetta l’host e che non c’è alcun addebito', async () => {
    mockParams = {};
    await renderSent();
    expect(screen.getByTestId('route:prenotazione-inviata')).toBeOnTheScreen();
    expect(screen.getByText('Richiesta inviata')).toBeOnTheScreen();
    expect(screen.getByText(/Sul sito non ti viene addebitato nulla/)).toBeOnTheScreen();
    expect(screen.queryByText(/controlla l'email|Ti abbiamo mandato per email/i)).toBeNull();
    await userEvent.press(button('Torna alla home'));
    expect(mockRouter.replace).toHaveBeenCalledWith('/');
    await userEvent.press(button('Vai ai miei soggiorni'));
    expect(mockRouter.push).toHaveBeenCalledWith('/miei-soggiorni');
  });

  it('caparra senza link: rimanda all’email', async () => {
    mockParams = { email: '1' };
    await renderSent();
    expect(screen.getByText(/Ti abbiamo mandato per email i dati/)).toBeOnTheScreen();
  });
});
