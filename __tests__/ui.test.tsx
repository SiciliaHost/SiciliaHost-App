import { render, screen, userEvent } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { I18nProvider } from '@/i18n';
import { Button, EmptyState, ErrorState, Header, Input, LoadingState } from '@/ui';

const mockBack = jest.fn();
const mockReplace = jest.fn();
let mockCanGoBack = true;
jest.mock('expo-router', () => ({
  useRouter: () => ({ back: mockBack, replace: mockReplace, canGoBack: () => mockCanGoBack }),
}));

const renderIt = (ui: ReactElement) => render(<I18nProvider deviceTags={['it']}>{ui}</I18nProvider>);

beforeEach(() => {
  mockBack.mockClear();
  mockReplace.mockClear();
  mockCanGoBack = true;
});

describe('Button', () => {
  it('si preme ed è annunciato come pulsante con la sua etichetta', async () => {
    const onPress = jest.fn();
    await renderIt(<Button label="Cerca" onPress={onPress} />);
    await userEvent.press(screen.getByRole('button', { name: 'Cerca' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['disabilitato', { disabled: true }],
    ['in corso', { loading: true }],
  ])('%s non risponde al tocco', async (_name, props) => {
    const onPress = jest.fn();
    await renderIt(<Button label="Invia" onPress={onPress} {...props} />);
    await userEvent.press(screen.getByRole('button', { name: 'Invia' }));
    expect(onPress).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Invia' })).toBeDisabled();
  });
});

describe('Input', () => {
  it('ha un’etichetta accessibile e mostra l’errore sotto il campo', async () => {
    await renderIt(<Input label="Email" error="Controlla l’indirizzo" />);
    expect(screen.getByLabelText('Email')).toBeOnTheScreen();
    expect(screen.getByText('Controlla l’indirizzo')).toBeOnTheScreen();
  });
});

describe('stati', () => {
  it('ErrorState traduce l’errore e offre «Riprova»', async () => {
    const onRetry = jest.fn();
    await renderIt(<ErrorState error={{ code: 'functions/unavailable', message: 'TESTO GREZZO' }} onRetry={onRetry} />);
    expect(screen.getByText('Il servizio non è disponibile in questo momento. Riprova tra poco.')).toBeOnTheScreen();
    expect(screen.queryByText(/TESTO GREZZO/)).toBeNull();
    await userEvent.press(screen.getByRole('button', { name: 'Riprova' }));
    expect(onRetry).toHaveBeenCalled();
  });

  it('ErrorState accetta anche una chiave di messaggio', async () => {
    await renderIt(<ErrorState messageKey="app.core.errors.network" />);
    expect(screen.getByText('Connessione assente. Controlla la rete e riprova.')).toBeOnTheScreen();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('EmptyState mostra l’azione solo se c’è', async () => {
    const onAction = jest.fn();
    await renderIt(<EmptyState title="Nessuna casa" actionLabel="Vedi tutte" onAction={onAction} />);
    await userEvent.press(screen.getByRole('button', { name: 'Vedi tutte' }));
    expect(onAction).toHaveBeenCalled();
  });

  it('LoadingState annuncia il caricamento', async () => {
    await renderIt(<LoadingState rows={2} />);
    expect(screen.getByLabelText('Caricamento in corso')).toBeOnTheScreen();
  });
});

describe('Header', () => {
  it('torna indietro', async () => {
    await renderIt(<Header title="Scheda casa" />);
    await userEvent.press(screen.getByRole('button', { name: 'Indietro' }));
    expect(mockBack).toHaveBeenCalled();
  });

  it('aperto da un link, «Indietro» porta alla home', async () => {
    mockCanGoBack = false;
    await renderIt(<Header title="Evento" />);
    await userEvent.press(screen.getByRole('button', { name: 'Indietro' }));
    expect(mockReplace).toHaveBeenCalledWith('/');
  });
});
