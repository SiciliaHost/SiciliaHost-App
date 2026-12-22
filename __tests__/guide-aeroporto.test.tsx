// Mondo «Dall'aeroporto»: dati ufficiali, nessuna cifra inventata, calcolo della navetta SiciliaHost.
import { fireEvent, render, screen, userEvent, within } from '@testing-library/react-native';
import { Alert, Linking } from 'react-native';
import type { ReactNode } from 'react';

import { APP_LANGUAGES, I18nProvider } from '@/i18n';
import { safeWebUrl, telUrl } from '@/features/guide/links';
import { isoDay } from '@/features/guide/model';
import { AIRPORT_OPTIONS } from '@/features/guide/worlds/aeroporto/data';
import { AeroportoScreen } from '@/features/guide/worlds/aeroporto';
import { normalizeTime, palermoShuttleQuote } from '@/features/guide/worlds/aeroporto/shuttle';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush, back: jest.fn(), replace: jest.fn(), canGoBack: () => true }) }));
const wrap = (ui: ReactNode, language = 'it') => <I18nProvider deviceTags={[language]}>{ui}</I18nProvider>;

describe('dati dell’aeroporto', () => {
  it('ogni modo ha fonte https e data di verifica; link e telefoni sono validi', () => {
    for (const option of AIRPORT_OPTIONS) {
      expect(safeWebUrl(option.source)).not.toBeNull();
      expect(safeWebUrl(option.officialUrl)).not.toBeNull();
      if (option.ticketsUrl) expect(safeWebUrl(option.ticketsUrl)).not.toBeNull();
      expect(option.verifiedAt).toMatch(isoDay);
      for (const contact of option.contacts ?? []) expect(telUrl(contact.number)).not.toBeNull();
    }
  });
  it('tutti i testi sono in quattro lingue non vuote', () => {
    for (const option of AIRPORT_OPTIONS) {
      const texts = [option.title, option.time, option.frequency, option.price?.note, ...option.details].filter(Boolean) as Record<string, string>[];
      for (const text of texts) for (const language of APP_LANGUAGES) expect(text[language]?.trim()).toBeTruthy();
    }
  });
  it('niente cifre senza fonte leggibile: il bus non ha prezzo né tempo di taxi inventati', () => {
    const by = Object.fromEntries(AIRPORT_OPTIONS.map((o) => [o.id, o]));
    expect(by.bus.price).toBeUndefined();
    expect(by.taxi.time).toBeUndefined();
    expect(by.train.price).toMatchObject({ amount: 6.8, kind: 'fixed' });
    expect(by.taxi.price).toMatchObject({ amount: 39, kind: 'from' });
    expect(by.sharing.price).toMatchObject({ amount: 10, kind: 'fixed' });
    expect(by.train.name).toContain('Genio express');
  });
});

describe('navetta SiciliaHost', () => {
  it('40 € di giorno, 50 € di notte (22:00-06:00) e nei festivi, con le tariffe del sito', () => {
    expect(palermoShuttleQuote('09:30', false)).toEqual({ price: 40, peak: false, reason: 'standard' });
    expect(palermoShuttleQuote('21:59', false)?.price).toBe(40);
    expect(palermoShuttleQuote('22:00', false)).toEqual({ price: 50, peak: true, reason: 'night' });
    expect(palermoShuttleQuote('05:59', false)?.reason).toBe('night');
    expect(palermoShuttleQuote('06:00', false)?.price).toBe(40);
    expect(palermoShuttleQuote('09:30', true)).toEqual({ price: 50, peak: true, reason: 'holiday' });
  });
  it('accetta 9:30 e 9.30, rifiuta il resto', () => {
    expect(normalizeTime('9:30')).toBe('09:30');
    expect(normalizeTime(' 21.05 ')).toBe('21:05');
    expect(normalizeTime('25:00')).toBeNull();
    expect(normalizeTime('')).toBeNull();
    expect(palermoShuttleQuote('boh', false)).toBeNull();
  });
});

describe('schermata', () => {
  beforeEach(() => {
    mockPush.mockClear();
    jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    jest.spyOn(Linking, 'openURL').mockResolvedValue(true as never);
  });
  afterEach(() => jest.restoreAllMocks());

  it('confronto: treno 6,80 €, taxi da 39 €, bus «sul sito ufficiale» al posto del prezzo', async () => {
    await render(wrap(<AeroportoScreen />));
    expect(screen.getByTestId('route:guida/aeroporto')).toBeOnTheScreen();
    expect(within(screen.getByTestId('airport-price:train')).getByText(/6,80/)).toBeOnTheScreen();
    expect(within(screen.getByTestId('airport-price:taxi')).getByText(/da 39/)).toBeOnTheScreen();
    expect(within(screen.getByTestId('airport-price:sharing')).getByText(/10/)).toBeOnTheScreen();
    expect(within(screen.getByTestId('airport-price:bus')).getByText('sul sito ufficiale')).toBeOnTheScreen();
    expect(screen.queryByText(/prossima partenza/i)).toBeNull();
    for (const id of ['bus', 'train', 'taxi', 'sharing', 'rental']) expect(screen.getByTestId(`airport-option:${id}`)).toBeOnTheScreen();
  });

  it('chiamare il bus chiede conferma e solo dopo apre il telefono', async () => {
    await render(wrap(<AeroportoScreen />));
    await userEvent.press(screen.getByRole('button', { name: 'Chiama Prestia e Comandè' }));
    expect(Alert.alert).toHaveBeenCalledTimes(1);
    expect(Linking.openURL).not.toHaveBeenCalled();
    const buttons = (Alert.alert as jest.Mock).mock.calls[0][2] as { text: string; onPress?: () => void }[];
    buttons[1].onPress?.();
    expect(Linking.openURL).toHaveBeenCalledWith('tel:+39091586351');
  });

  it('la navetta: tariffe del sito, calcolo per orario e per festivo, invito a scegliere la casa', async () => {
    await render(wrap(<AeroportoScreen />));
    expect(screen.getByText('Navetta per i tuoi spostamenti')).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByTestId('airport-shuttle-time'), '23:30');
    expect(within(screen.getByTestId('airport-shuttle-result')).getByText(/50/)).toBeOnTheScreen();
    expect(screen.getByLabelText(/Tariffa notturna/)).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByTestId('airport-shuttle-time'), '9:30');
    expect(screen.getByLabelText(/Tariffa ordinaria.*40/)).toBeOnTheScreen();
    await userEvent.press(screen.getByTestId('airport-shuttle-holiday'));
    expect(screen.getByLabelText(/Tariffa festiva.*50/)).toBeOnTheScreen();
    await userEvent.press(screen.getByTestId('airport-shuttle-cta'));
    expect(mockPush).toHaveBeenCalledWith('/search');
  });

  it('verso il centro: le prossime partenze nell’app, con meta la Stazione Centrale e partenza dall’aeroporto', async () => {
    (Linking.openURL as jest.Mock).mockClear();
    await render(wrap(<AeroportoScreen />));
    await userEvent.press(screen.getByRole('button', { name: 'Prossimi mezzi per la Stazione Centrale' }));
    expect(Linking.openURL).not.toHaveBeenCalled();
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/guida/partenze',
      params: { name: 'Stazione Centrale, Palermo', lat: '38.1097', lng: '13.3671', fromName: 'Aeroporto di Palermo', fromLat: '38.1861', fromLng: '13.1042' },
    });
  });

  it('un orario scritto male dà un errore e nessun prezzo', async () => {
    await render(wrap(<AeroportoScreen />));
    await fireEvent.changeText(screen.getByTestId('airport-shuttle-time'), '99:99');
    expect(screen.getByText('Scrivi l’orario così: 21:30')).toBeOnTheScreen();
    expect(screen.queryByTestId('airport-shuttle-result')).toBeNull();
  });

  it('in inglese i confronti e la navetta sono tradotti', async () => {
    await render(wrap(<AeroportoScreen />, 'en'));
    expect(screen.getByText('Quick comparison')).toBeOnTheScreen();
    expect(within(screen.getByTestId('airport-price:bus')).getByText('on the official website')).toBeOnTheScreen();
  });
});
