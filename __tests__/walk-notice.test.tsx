// L'avviso sulla posizione prima della prima guida: pulsante e controllore veri, porte native finte.
// Ogni test ha un controllore nuovo: il consenso si ricorda anche in memoria.
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Alert, Platform } from 'react-native';

import type { WalkController } from '@/features/walk/runtime/controller';
import { StartWalkButton } from '@/features/walk/screen/StartWalkButton';
import { I18nProvider } from '@/i18n';

import { setup, stop, tourRequest } from './walk-runtime-fakes';

const mockPush = jest.fn();
const mockCurrent: { controller: WalkController | null } = { controller: null };
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@/features/walk/runtime/instance', () => ({
  get walkController() {
    return mockCurrent.controller;
  },
}));

type Fakes = ReturnType<typeof setup>;
const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);

/** Un telefono su cui la guida non è mai partita. */
function firstTime(): Fakes {
  const all = setup();
  delete all.preferences.stored.noticeAccepted;
  mockCurrent.controller = all.controller;
  return all;
}

const show = (language = 'it') =>
  render(
    <I18nProvider deviceTags={[language]}>
      <StartWalkButton kind="place" stops={[stop('quattro-canti')]} label="Portami lì" />
    </I18nProvider>
  );
const tap = () => act(async () => fireEvent.press(screen.getByTestId('walk-start')));
/** L'ultima finestra mostrata. */
const notice = () => {
  const [title, body, buttons, options] = alert.mock.calls.at(-1)!;
  return { title, body, buttons: buttons!, options, labels: buttons!.map((button) => button.text) };
};
const press = (label: string) => act(async () => notice().buttons.find((button) => button.text === label)!.onPress?.());

const expectNothingRead = (all: Fakes) => {
  expect(all.location.requestPermission).not.toHaveBeenCalled();
  expect(all.location.current).not.toHaveBeenCalled();
  expect(all.location.start).not.toHaveBeenCalled();
  expect(all.notifications.prepare).not.toHaveBeenCalled();
  expect(all.preferences.stored.noticeAccepted).toBeUndefined();
  expect(mockPush).not.toHaveBeenCalled();
};

beforeEach(() => {
  alert.mockClear();
  mockPush.mockClear();
  jest.replaceProperty(Platform, 'OS', 'android');
});

describe('prima volta', () => {
  it('l’avviso viene prima della richiesta del sistema; «Inizia» fa partire la guida', async () => {
    const all = firstTime();
    all.location.willAsk.mockResolvedValue(true);
    await show();
    await tap();
    expect(alert).toHaveBeenCalledTimes(1);
    expect(notice().title).toBe('La guida usa la tua posizione');
    expect(notice().body).toContain('anche quando l’app è in background o lo schermo è spento');
    expect(notice().labels).toEqual(['Non ora', 'Inizia']);
    expectNothingRead(all);

    await press('Inizia');
    expect(all.location.requestPermission).toHaveBeenCalledTimes(1);
    expect(all.location.start).toHaveBeenCalledTimes(1);
    expect(all.preferences.stored.noticeAccepted).toBe(true);
    expect(mockPush).toHaveBeenCalledWith('/cammina');
    expect(alert).toHaveBeenCalledTimes(1);
  });

  it('col permesso già concesso l’avviso c’è lo stesso', async () => {
    const all = firstTime();
    all.location.willAsk.mockResolvedValue(false);
    await show();
    await tap();
    expect(notice().labels).toEqual(['Non ora', 'Inizia']);
    expectNothingRead(all);
  });

  it('meta fuori dalla zona: si dice subito, senza avviso', async () => {
    const all = firstTime();
    await render(
      <I18nProvider deviceTags={['it']}>
        <StartWalkButton kind="place" stops={[{ id: 'x', name: 'Cefalù', lat: 38.04, lng: 14.02 }]} label="Portami lì" />
      </I18nProvider>
    );
    await tap();
    expect(alert).not.toHaveBeenCalled();
    expect(screen.getByTestId('walk-start-error')).toBeOnTheScreen();
    expectNothingRead(all);
  });
});

describe('rifiuto', () => {
  it('«Non ora» non avvia e non salva nulla; al tocco dopo l’avviso torna', async () => {
    const all = firstTime();
    await show();
    await tap();
    await press('Non ora');
    expectNothingRead(all);
    expect(all.controller.getSnapshot().status).toBe('idle');
    expect(screen.queryByTestId('walk-start-error')).toBeNull();
    await tap();
    expect(alert).toHaveBeenCalledTimes(2);
  });

  it('«indietro» e il tocco fuori chiudono la finestra e valgono come «Non ora»', async () => {
    const all = firstTime();
    await show();
    await tap();
    expect(notice().options?.cancelable).toBe(true);
    await act(async () => notice().options?.onDismiss?.());
    expectNothingRead(all);
    await tap();
    expect(alert).toHaveBeenCalledTimes(2);
  });

  it('sì all’avviso ma no al sistema: la guida non parte e la volta dopo si rispiega', async () => {
    const all = firstTime();
    all.location.requestPermission.mockResolvedValue('denied');
    await show();
    await tap();
    await press('Inizia');
    expect(screen.getByTestId('walk-start-error')).toHaveTextContent('Senza la posizione non posso guidarti.');
    expect(all.location.current).not.toHaveBeenCalled();
    expect(all.preferences.stored.noticeAccepted).toBeUndefined();
    await tap();
    expect(alert).toHaveBeenCalledTimes(2);
  });
});

describe('volte dopo', () => {
  it('non si ripete, nemmeno dopo un riavvio dell’app', async () => {
    const all = firstTime();
    await show();
    await tap();
    await press('Inizia');
    await act(async () => all.controller.end());
    await tap();
    expect(alert).toHaveBeenCalledTimes(1);
    expect(all.location.start).toHaveBeenCalledTimes(2);

    const again = firstTime();
    Object.assign(again.preferences.stored, all.preferences.stored);
    await tap();
    expect(alert).toHaveBeenCalledTimes(1);
    expect(again.location.start).toHaveBeenCalledTimes(1);
  });

  it('gli interruttori di voce e curiosità non cancellano il sì, e il sì non cancella loro', async () => {
    const all = firstTime();
    all.preferences.stored.voice = true;
    all.preferences.stored.stories = false;
    await all.controller.start(tourRequest(), { noticeAccepted: true });
    expect(all.preferences.stored).toMatchObject({ noticeAccepted: true, voice: true, stories: false });
    all.controller.setVoice(false);
    expect(all.preferences.stored).toMatchObject({ noticeAccepted: true, voice: false });
  });

  it('nelle preferenze ci sono solo sì e no', async () => {
    const all = firstTime();
    await all.controller.start(tourRequest(), { noticeAccepted: true });
    expect(Object.values(all.preferences.stored).map((value) => typeof value)).toEqual(Array(5).fill('boolean'));
  });
});

describe('iPhone', () => {
  beforeEach(() => jest.replaceProperty(Platform, 'OS', 'ios'));

  it('prima della richiesta del sistema: un solo pulsante, «Continua»', async () => {
    const all = firstTime();
    all.location.willAsk.mockResolvedValue(true);
    await show();
    await tap();
    expect(notice().labels).toEqual(['Continua']);
    expectNothingRead(all);
    await press('Continua');
    expect(all.location.requestPermission).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith('/cammina');
  });

  it('col permesso già concesso non segue nessuna richiesta: si può dire di no', async () => {
    const all = firstTime();
    all.location.willAsk.mockResolvedValue(false);
    await show();
    await tap();
    expect(notice().labels).toEqual(['Non ora', 'Inizia']);
    await press('Non ora');
    expectNothingRead(all);
  });
});

it('chiunque avvii la guida, senza il sì il controllore non parte', async () => {
  const all = firstTime();
  all.location.willAsk.mockResolvedValue(true);
  await expect(all.controller.start(tourRequest())).resolves.toEqual({ ok: false, reason: 'notice', asksPermission: true });
  expect(all.controller.getSnapshot().status).toBe('idle');
  expectNothingRead(all);
});
