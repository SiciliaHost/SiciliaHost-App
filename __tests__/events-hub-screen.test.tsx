// Il Guest Hub montato davvero (menu a riquadri, sezioni, stati), con il backend finto.
import { render, screen, userEvent, waitFor } from '@testing-library/react-native';
import * as Clipboard from 'expo-clipboard';
import type { ReactNode } from 'react';
import { Alert, Linking } from 'react-native';

import { ApiError, getMyGuestHubData, GuestHubNotFoundError, loadGuestHub } from '@/api';
import { useAuth } from '@/auth';
import { GuestCodeHub, MyStayHub } from '@/features/events/hub/GuestHubScreens';
import { I18nProvider } from '@/i18n';

import { makeHub, makePendingHub } from './fixtures/events';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, back: jest.fn(), replace: jest.fn(), canGoBack: () => true }),
  useNavigation: () => ({ setOptions: jest.fn() }),
  useFocusEffect: (effect: () => void | (() => void)) => require('react').useEffect(effect, [effect]),
}));
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(async () => true) }));
jest.mock('@/auth', () => ({ useAuth: jest.fn() }));
jest.mock('@/api', () => {
  const errors = jest.requireActual('@/api/errors');
  class GuestHubNotFoundError extends Error {}
  return { ...errors, GuestHubNotFoundError, loadGuestHub: jest.fn(), getMyGuestHubData: jest.fn() };
});

const load = jest.mocked(loadGuestHub);
const mine = jest.mocked(getMyGuestHubData);
const auth = jest.mocked(useAuth);
const copy = jest.mocked(Clipboard.setStringAsync);
const openURL = jest.spyOn(Linking, 'openURL');
const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);

const refreshUser = jest.fn(async () => null);
const session = (user: { uid: string } | null, loading = false) =>
  ({ user, loading, emailVerified: !!user, signOut: jest.fn(), refreshUser }) as unknown as ReturnType<typeof useAuth>;

const wrap = (ui: ReactNode) => <I18nProvider deviceTags={['it']}>{ui}</I18nProvider>;
const tile = (name: RegExp) => screen.getByRole('button', { name });
const press = (name: string | RegExp) => userEvent.press(screen.getByRole('button', { name }));

beforeEach(() => {
  jest.clearAllMocks();
  openURL.mockResolvedValue(undefined);
  auth.mockReturnValue(session({ uid: 'utente-1' }));
});

describe('Guest Hub con codice', () => {
  const open = async () => {
    await render(wrap(<GuestCodeHub testID="h" code="CODICE-FINTO" />));
    await screen.findByText('Casa Esempio');
  };

  it('mostra il caricamento senza perdere il testID', async () => {
    load.mockReturnValue(new Promise(() => undefined));
    await render(wrap(<GuestCodeHub testID="h" code="CODICE-FINTO" />));
    expect(screen.getByTestId('h')).toBeOnTheScreen();
    expect(screen.getByText('Stiamo preparando il tuo Guest Hub…')).toBeOnTheScreen();
  });

  it('il menu ha i riquadri con i dati veri; la password non si vede dal menu', async () => {
    load.mockResolvedValue(makeHub());
    await open();
    for (const name of [/^Wi-Fi/, /^Arrivo e partenza/, /^Indirizzo e mappa/, /^Regole/, /^Consigli locali/, /^Contatti host/, /^Eventi/]) {
      expect(tile(name)).toBeOnTheScreen();
    }
    expect(screen.getByText('rete-di-prova')).toBeOnTheScreen();
    expect(screen.queryByText('password-inventata')).toBeNull();
  });

  it('Wi-Fi: si copiano password e nome della rete', async () => {
    load.mockResolvedValue(makeHub());
    await open();
    await press(/^Wi-Fi/);
    expect(screen.getByText('password-inventata')).toBeOnTheScreen();
    await press('Copia password');
    expect(copy).toHaveBeenLastCalledWith('password-inventata');
    expect(await screen.findByRole('button', { name: 'Copiato' })).toBeOnTheScreen();
    await press('Copia nome rete');
    expect(copy).toHaveBeenLastCalledWith('rete-di-prova');
  });

  it('se la copia non riesce lo dice', async () => {
    load.mockResolvedValue(makeHub());
    copy.mockRejectedValueOnce(new Error('no'));
    await open();
    await press(/^Wi-Fi/);
    await press('Copia password');
    expect(await screen.findByText(/Non riesco a copiare/)).toBeOnTheScreen();
  });

  it('indirizzo: mappa con il punto esatto, e il pulsante apre la mappa dell’app', async () => {
    load.mockResolvedValue(makeHub());
    await open();
    await press(/^Indirizzo e mappa/);
    expect(screen.getByTestId('webview')).toBeOnTheScreen();
    await press('Mappa e come arrivare');
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/mappa', params: expect.objectContaining({ lat: '38.1', lng: '13.3' }) });
    expect(openURL).not.toHaveBeenCalled();
    expect(alert).not.toHaveBeenCalled();
  });

  it('arrivo e partenza: date e cose da fare prima di partire', async () => {
    load.mockResolvedValue(makeHub());
    await open();
    await press(/^Arrivo e partenza/);
    expect(screen.getByText('venerdì 4 dicembre')).toBeOnTheScreen();
    expect(screen.getByText('martedì 8 dicembre')).toBeOnTheScreen();
    expect(screen.getByText('Lascia le chiavi sul tavolo.')).toBeOnTheScreen();
  });

  it('contatti: WhatsApp, telefono dell’host e del referente', async () => {
    load.mockResolvedValue(makeHub());
    await open();
    await press(/^Contatti host/);
    await press('Scrivi su WhatsApp');
    await press('Chiama +39 000 000 0000');
    await press('Chiama +39 000 111 2222');
    expect(openURL.mock.calls.map(([url]) => url)).toEqual([
      'https://wa.me/390000000000',
      'tel:+390000000000',
      'tel:+390001112222',
    ]);
  });

  it('se il telefono non può chiamare, avvisa', async () => {
    load.mockResolvedValue(makeHub());
    openURL.mockRejectedValue(new Error('niente telefono'));
    await open();
    await press(/^Contatti host/);
    await press('Chiama +39 000 000 0000');
    await waitFor(() => expect(alert).toHaveBeenCalledWith('Non riesco ad aprire il link su questo telefono.'));
  });

  it('un evento del soggiorno porta al suo dettaglio', async () => {
    load.mockResolvedValue(makeHub());
    await open();
    await press(/^Eventi/);
    await press(/^Festa di prova/);
    expect(mockPush).toHaveBeenCalledWith('/eventi/ev-1');
  });

  it('prenotazione non confermata: solo ciò che c’è, e si dice perché', async () => {
    load.mockResolvedValue(makePendingHub());
    await open();
    expect(tile(/^Arrivo e partenza/)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /^Wi-Fi/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Contatti host/ })).toBeNull();
    expect(screen.getByText(/quando la prenotazione è confermata/)).toBeOnTheScreen();
  });

  it('codice inesistente: lo dice, senza «riprova»', async () => {
    load.mockRejectedValue(new GuestHubNotFoundError());
    await render(wrap(<GuestCodeHub testID="h" code="SBAGLIATO" />));
    expect(await screen.findByText('Non troviamo questo Guest Hub')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Riprova' })).toBeNull();
    expect(screen.getByTestId('h')).toBeOnTheScreen();
  });

  it('rete assente: messaggio chiaro e «riprova» che funziona', async () => {
    load.mockRejectedValueOnce(new ApiError('network')).mockResolvedValueOnce(makeHub());
    await render(wrap(<GuestCodeHub testID="h" code="CODICE-FINTO" />));
    expect(await screen.findByText('Connessione assente. Controlla la rete e riprova.')).toBeOnTheScreen();
    await press('Riprova');
    expect(await screen.findByText('Casa Esempio')).toBeOnTheScreen();
  });
});

describe('Guest Hub di un mio soggiorno', () => {
  it('senza accesso invita ad accedere e non chiama il server', async () => {
    auth.mockReturnValue(session(null));
    await render(wrap(<MyStayHub testID="h" bookingId="b1" />));
    await press('Accedi');
    expect(mockPush).toHaveBeenCalledWith('/accedi');
    expect(mine).not.toHaveBeenCalled();
    expect(screen.getByTestId('h')).toBeOnTheScreen();
  });

  it('mentre legge la sessione aspetta', async () => {
    auth.mockReturnValue(session(null, true));
    await render(wrap(<MyStayHub testID="h" bookingId="b1" />));
    expect(screen.getByTestId('h')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Accedi' })).toBeNull();
  });

  it('connesso: legge il soggiorno', async () => {
    mine.mockResolvedValue(makeHub());
    await render(wrap(<MyStayHub testID="h" bookingId="b1" />));
    expect(await screen.findByText('Casa Esempio')).toBeOnTheScreen();
    expect(mine).toHaveBeenCalledWith('b1');
  });

  it('«riprova» rinnova il token prima di richiamare il server', async () => {
    mine.mockRejectedValueOnce(new ApiError('email-not-verified')).mockResolvedValueOnce(makeHub());
    await render(wrap(<MyStayHub testID="h" bookingId="b1" />));
    expect(await screen.findByText('Conferma la tua email per continuare.')).toBeOnTheScreen();
    await press('Riprova');
    expect(await screen.findByText('Casa Esempio')).toBeOnTheScreen();
    expect(refreshUser).toHaveBeenCalled();
  });
});
