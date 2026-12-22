// Mondo «Numeri utili»: dati con fonte, stato «attivo adesso» (guardia medica, ZTL), chiamate con conferma.
import { render, screen, userEvent, within } from '@testing-library/react-native';
import { Alert, Linking } from 'react-native';
import type { ReactNode } from 'react';

import { APP_LANGUAGES, I18nProvider } from '@/i18n';
import { isoDay } from '@/features/guide/model';
import { safeWebUrl, telUrl } from '@/features/guide/links';
import { ASP_CONTACTS, EMERGENCY_NUMBERS, HOSPITALS, LOST_AIRPORT, PARKING_UNGHERIA, POLICE, ZTL_CALLCENTER, ZTL_SUMMER, ZTL_WINTER, LINKS } from '@/features/guide/worlds/numeri/data';
import { NumeriScreen } from '@/features/guide/worlds/numeri';
import { guardiaMedicaStatus, isTouristGuardSeason, isZtlSummerSchedule, ztlStatus } from '@/features/guide/worlds/numeri/status';
import { everyDay } from '@/features/guide/hours';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush, back: jest.fn(), replace: jest.fn(), canGoBack: () => true }) }));

const wrap = (ui: ReactNode, language = 'it') => <I18nProvider deviceTags={[language]}>{ui}</I18nProvider>;
const at = (iso: string) => new Date(iso);
// Martedì 1 dicembre 2026, 10:00 a Roma.
const TUESDAY_MORNING = at('2026-12-01T09:00:00Z');

describe('guardia medica (continuità assistenziale)', () => {
  it('feriale: dalle 20:00 alle 8:00 del giorno dopo', () => {
    expect(guardiaMedicaStatus(at('2026-12-01T09:00:00Z'))).toEqual({ state: 'inactive', from: '20:00' }); // mar 10:00
    expect(guardiaMedicaStatus(at('2026-12-01T20:00:00Z'))).toEqual({ state: 'active' }); // mar 21:00
    expect(guardiaMedicaStatus(at('2026-12-01T02:00:00Z'))).toEqual({ state: 'active' }); // mar 03:00
    expect(guardiaMedicaStatus(at('2026-12-01T07:30:00Z'))).toEqual({ state: 'inactive', from: '20:00' }); // mar 08:30
  });
  it('sabato dalle 10:00; domenica 24 ore su 24; lunedì fino alle 8:00', () => {
    expect(guardiaMedicaStatus(at('2026-12-05T08:30:00Z'))).toEqual({ state: 'inactive', from: '10:00' }); // sab 09:30
    expect(guardiaMedicaStatus(at('2026-12-05T09:30:00Z'))).toEqual({ state: 'active' }); // sab 10:30
    expect(guardiaMedicaStatus(at('2026-12-06T12:00:00Z'))).toEqual({ state: 'active' }); // dom
    expect(guardiaMedicaStatus(at('2026-12-07T06:30:00Z'))).toEqual({ state: 'active' }); // lun 07:30
  });
  it('il giorno prima di una festa (7 dicembre, prima dell’Immacolata) vale come prefestivo', () => {
    expect(guardiaMedicaStatus(at('2026-12-07T08:00:00Z'))).toEqual({ state: 'inactive', from: '10:00' }); // lun 09:00
    expect(guardiaMedicaStatus(at('2026-12-07T10:30:00Z'))).toEqual({ state: 'active' }); // lun 11:30
    expect(guardiaMedicaStatus(at('2026-12-08T12:00:00Z'))).toEqual({ state: 'active' }); // Immacolata
  });
});

describe('guardia medica turistica', () => {
  it.each([
    ['2026-06-15T10:00:00Z', false],
    ['2026-06-16T10:00:00Z', true],
    ['2026-09-15T10:00:00Z', true],
    ['2026-09-16T10:00:00Z', false],
    ['2026-12-01T10:00:00Z', false],
  ])('%s -> %s', (iso, expected) => expect(isTouristGuardSeason(at(iso))).toBe(expected));
});

describe('ZTL', () => {
  it('orario estivo dal 1° maggio al 31 ottobre, invernale il resto', () => {
    expect(isZtlSummerSchedule(at('2026-04-30T10:00:00Z'))).toBe(false);
    expect(isZtlSummerSchedule(at('2026-05-01T10:00:00Z'))).toBe(true);
    expect(isZtlSummerSchedule(at('2026-10-31T10:00:00Z'))).toBe(true);
    expect(isZtlSummerSchedule(at('2026-11-01T10:00:00Z'))).toBe(false);
  });
  it('attiva il martedì mattina fino alle 20:00, poi riprende domani alle 8:00', () => {
    expect(ztlStatus(TUESDAY_MORNING)).toEqual({ state: 'open', until: '20:00' });
    expect(ztlStatus(at('2026-12-01T20:00:00Z'))).toEqual({ state: 'closed', next: { daysAhead: 1, weekday: 'wed', time: '08:00' } });
  });
  it('inverno: venerdì sera riprende alle 23:00; estate: il venerdì dura fino al sabato alle 6:00', () => {
    expect(ztlStatus(at('2026-12-04T20:00:00Z'))).toEqual({ state: 'closed', next: { daysAhead: 0, weekday: 'fri', time: '23:00' } });
    expect(ztlStatus(at('2026-07-17T19:00:00Z'))).toEqual({ state: 'open', until: '06:00' });
    expect(ztlStatus(at('2026-07-18T19:00:00Z'))).toEqual({ state: 'open', until: '06:00' }); // sabato sera fino a domenica
  });
  it('le due tabelle coprono la settimana', () => {
    for (const table of [ZTL_SUMMER, ZTL_WINTER]) expect(Object.keys({ ...everyDay([]), ...table })).toHaveLength(7);
  });
});

describe('dati con fonte', () => {
  const items = [...EMERGENCY_NUMBERS, ...HOSPITALS, ...ASP_CONTACTS, POLICE, LOST_AIRPORT, PARKING_UNGHERIA];
  it('ogni voce ha una fonte https e una data di verifica', () => {
    for (const item of items) {
      expect(safeWebUrl(item.source)).not.toBeNull();
      expect(item.verifiedAt).toMatch(isoDay);
    }
    for (const url of Object.values(LINKS)) expect(safeWebUrl(url)).not.toBeNull();
  });
  it('ogni numero è componibile e ogni testo è in quattro lingue non vuote', () => {
    for (const item of items) if ('number' in item && item.number) expect(telUrl(item.number)).not.toBeNull();
    expect(telUrl(ZTL_CALLCENTER.number)).not.toBeNull();
    const texts = [...EMERGENCY_NUMBERS.map((e) => e.label), ...HOSPITALS.map((h) => h.name), POLICE.name, PARKING_UNGHERIA.name, PARKING_UNGHERIA.text];
    for (const text of texts) for (const language of APP_LANGUAGES) expect(text[language].trim()).not.toBe('');
  });
  it('i numeri portano il nome dato dalla fonte (112 = Carabinieri)', () => {
    expect(EMERGENCY_NUMBERS.map((e) => [e.number, e.label.it])).toEqual([
      ['112', 'Carabinieri'],
      ['113', 'Polizia di Stato'],
      ['115', 'Vigili del fuoco'],
      ['118', 'Emergenza sanitaria'],
      ['1530', 'Guardia costiera: emergenza in mare'],
      ['1515', 'Incendio boschivo'],
    ]);
  });
});

describe('schermata', () => {
  let alert: jest.SpyInstance;
  let open: jest.SpyInstance;
  beforeEach(() => {
    alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true as never);
    alert.mockClear();
    open.mockClear();
  });
  afterEach(() => jest.restoreAllMocks());

  it('mostra lo stato di adesso: ZTL attiva, guardia medica non in servizio, fuori stagione turistica', async () => {
    await render(wrap(<NumeriScreen now={TUESDAY_MORNING} />));
    expect(screen.getByTestId('route:guida/numeri')).toBeOnTheScreen();
    expect(screen.getByLabelText('ZTL attiva adesso, fino alle 20:00')).toBeOnTheScreen();
    expect(screen.getByLabelText('Non in servizio adesso: riprende alle 20:00')).toBeOnTheScreen();
    expect(screen.getByLabelText('Fuori stagione: riprende il 16 giugno')).toBeOnTheScreen();
    // Oggetti smarriti dell'aeroporto: martedì 10:00 è nella fascia 10:00-13:00.
    expect(screen.getByLabelText('Aperto fino alle 13:00')).toBeOnTheScreen();
  });

  it('il 112 non compone finché non si conferma: prima l’avviso, poi tel:112', async () => {
    await render(wrap(<NumeriScreen now={TUESDAY_MORNING} />));
    await userEvent.press(screen.getByTestId('emergency-hero'));
    expect(alert).toHaveBeenCalledTimes(1);
    expect(alert.mock.calls[0][0]).toBe('Chiamare Carabinieri?');
    expect(open).not.toHaveBeenCalled();
    const buttons = alert.mock.calls[0][2] as { text: string; onPress?: () => void }[];
    expect(buttons.map((b) => b.text)).toEqual(['Annulla', 'Chiama']);
    buttons[0].onPress?.();
    expect(open).not.toHaveBeenCalled();
    buttons[1].onPress?.();
    expect(open).toHaveBeenCalledWith('tel:112');
  });

  it('le altre emergenze hanno la loro tessera e la stessa conferma', async () => {
    await render(wrap(<NumeriScreen now={TUESDAY_MORNING} />));
    await userEvent.press(screen.getByTestId('emergency:118'));
    expect(alert.mock.calls[0][0]).toBe('Chiamare Emergenza sanitaria?');
    expect(open).not.toHaveBeenCalled();
    for (const number of ['113', '115', '118', '1530', '1515']) expect(screen.getByTestId(`emergency:${number}`)).toBeOnTheScreen();
  });

  it('un ospedale si apre sulla mappa dell’app, con il punto verificato', async () => {
    await render(wrap(<NumeriScreen now={TUESDAY_MORNING} />));
    const card = screen.getByTestId('contact:policlinico');
    await userEvent.press(screen.getAllByRole('button', { name: 'Mappa e come arrivare' })[HOSPITALS.findIndex((h) => h.id === 'policlinico')]);
    expect(card).toBeOnTheScreen();
    expect(open).not.toHaveBeenCalled();
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/mappa', params: { name: 'Policlinico Paolo Giaccone', lat: '38.10608', lng: '13.35996', address: 'Via del Vespro 129, 90127 Palermo' } });
  });

  it('in inglese i testi sono tradotti', async () => {
    await render(wrap(<NumeriScreen now={TUESDAY_MORNING} />, 'en'));
    expect(screen.getByLabelText('ZTL active now, until 20:00')).toBeOnTheScreen();
    expect(within(screen.getByTestId('emergency-hero')).getByText('Call 112: Carabinieri')).toBeOnTheScreen();
  });
});
