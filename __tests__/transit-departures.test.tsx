// La schermata delle partenze con backend e posizione finti: spiegazione prima del permesso,
// permesso negato, scaduto, errori, orari che invecchiano, mappa con i dati giusti.
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { Linking } from 'react-native';

import { call } from '@/api/callables';
import { ApiError } from '@/api/errors';
import { NextDepartures } from '@/features/transit/NextDepartures';
import { askPermission, LocationError, readPermission, readPosition } from '@/features/transit/location';
import { I18nProvider } from '@/i18n';

import { DESTINATION, NOW, minutes, rawResponse } from './transit-fixtures';

const mockMotion = { reduce: false };
jest.mock('react-native-reanimated', () => {
  const actual = jest.requireActual('react-native-reanimated');
  return new Proxy(actual, { get: (target, key) => (key === 'useReducedMotion' ? () => mockMotion.reduce : target[key]) });
});
jest.mock('@/features/transit/location', () => {
  class LocationError extends Error {
    reason: string;
    constructor(reason: string) {
      super(reason);
      this.reason = reason;
    }
  }
  return { LocationError, readPermission: jest.fn(), askPermission: jest.fn(), readPosition: jest.fn() };
});
jest.mock('@/api/callables', () => ({ call: jest.fn() }));

const callMock = call as jest.Mock;
const permission = readPermission as jest.Mock;
const ask = askPermission as jest.Mock;
const position = readPosition as jest.Mock;

const HOME = { name: 'Casa Ballarò', lat: 38.1105, lng: 13.3589 };
const CENTER = { lat: 38.1158, lng: 13.3615 };

async function open(props: { home?: typeof HOME } = {}) {
  await render(
    <I18nProvider deviceTags={['it']}>
      <NextDepartures destination={DESTINATION} {...props} />
    </I18nProvider>
  );
}
const flush = () => act(async () => undefined);
const press = async (testID: string) => {
  await fireEvent.press(screen.getByTestId(testID));
  await flush();
};
const configOf = (html: string) => JSON.parse(html.slice(html.indexOf('var CONFIG=')).match(/^var CONFIG=(.*);$/m)![1]);

beforeEach(() => {
  jest.useFakeTimers({ now: NOW });
  jest.clearAllMocks();
  mockMotion.reduce = false;
  permission.mockResolvedValue('granted');
  ask.mockResolvedValue('granted');
  position.mockResolvedValue({ lat: 38.1155, lng: 13.3612 });
  callMock.mockResolvedValue(rawResponse());
  jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined);
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('permesso della posizione', () => {
  it('prima spiega, e chiede solo dopo il tocco; nessuna chiamata al backend prima', async () => {
    permission.mockResolvedValue('undetermined');
    await open();
    await flush();
    expect(screen.getByText('Le fermate vicino a te')).toBeOnTheScreen();
    expect(screen.getByText(/non la salviamo/)).toBeOnTheScreen();
    expect(ask).not.toHaveBeenCalled();
    expect(callMock).not.toHaveBeenCalled();

    await press('permission-allow');
    expect(ask).toHaveBeenCalledTimes(1);
    expect(callMock).toHaveBeenCalledTimes(1);
  });

  it('se il permesso c’è già non chiede nulla e va dritto agli orari', async () => {
    await open();
    await flush();
    expect(ask).not.toHaveBeenCalled();
    expect(screen.queryByTestId('permission-allow')).toBeNull();
    expect(screen.getByText('Da prendere qui vicino')).toBeOnTheScreen();
  });

  it('manda al backend solo posizione e meta arrotondate a 4 decimali', async () => {
    position.mockResolvedValue({ lat: 38.1155123, lng: 13.3612987 });
    await open();
    await flush();
    expect(callMock).toHaveBeenCalledWith('getNearbyDepartures', {
      from: { lat: 38.1155, lng: 13.3613 },
      to: { lat: 38.1203, lng: 13.3573 },
      radiusM: 500,
      limit: 6,
    });
  });

  it('negato: spiega e offre il centro, la casa e un punto sulla mappa; il centro funziona', async () => {
    permission.mockResolvedValue('denied');
    await open({ home: HOME });
    await flush();
    expect(screen.getByText('Senza la posizione')).toBeOnTheScreen();
    for (const id of ['origin:center', 'origin:home', 'origin:pick', 'permission-retry']) expect(screen.getByTestId(id)).toBeOnTheScreen();
    expect(screen.getByText('Da Casa Ballarò')).toBeOnTheScreen();
    expect(callMock).not.toHaveBeenCalled();

    await press('origin:center');
    expect(callMock).toHaveBeenCalledWith('getNearbyDepartures', expect.objectContaining({ from: CENTER }));
    expect(screen.getByText('Centro di Palermo (Quattro Canti)')).toBeOnTheScreen();
  });

  it('negato per sempre: porta alle Impostazioni; la casa è un’alternativa solo se nota', async () => {
    permission.mockResolvedValue('blocked');
    await open();
    await flush();
    expect(screen.getByText(/bloccata per SiciliaHost/)).toBeOnTheScreen();
    expect(screen.queryByTestId('origin:home')).toBeNull();
    await press('permission-settings');
    expect(Linking.openSettings).toHaveBeenCalled();
  });

  it('dalla casa parte con le sue coordinate', async () => {
    permission.mockResolvedValue('denied');
    await open({ home: HOME });
    await flush();
    await press('origin:home');
    expect(callMock).toHaveBeenCalledWith('getNearbyDepartures', expect.objectContaining({ from: { lat: 38.1105, lng: 13.3589 } }));
  });

  it('posizione non trovata (al chiuso): messaggio, riprova e alternative', async () => {
    position.mockRejectedValueOnce(new LocationError('timeout'));
    await open();
    await flush();
    expect(screen.getByText(/forse sei al chiuso/)).toBeOnTheScreen();
    expect(screen.getByTestId('origin:center')).toBeOnTheScreen();
    await press('permission-retry');
    expect(screen.getByText('Da prendere qui vicino')).toBeOnTheScreen();
  });

  it('localizzazione spenta: invita ad accenderla', async () => {
    position.mockRejectedValueOnce(new LocationError('services-off'));
    await open();
    await flush();
    expect(screen.getByText(/localizzazione del telefono è spenta/)).toBeOnTheScreen();
    expect(screen.getByTestId('permission-settings')).toBeOnTheScreen();
  });

  it('un punto scelto sulla mappa diventa la partenza (arrotondato)', async () => {
    permission.mockResolvedValue('denied');
    await open();
    await flush();
    await press('origin:pick');
    expect(screen.getByTestId('transit-pick-sheet')).toBeOnTheScreen();
    const html = screen.getByTestId('webview').props.source.html as string;
    expect(configOf(html).mode).toBe('pick');
    expect(screen.getByTestId('pick-confirm')).toBeDisabled();
    await act(async () => {
      screen.getByTestId('webview').props.onMessage({ nativeEvent: { data: '{"type":"pick","lat":38.123456,"lng":13.350001}' } });
    });
    await press('pick-confirm');
    expect(callMock).toHaveBeenCalledWith('getNearbyDepartures', expect.objectContaining({ from: { lat: 38.1235, lng: 13.35 } }));
    expect(screen.getByText('Il punto scelto sulla mappa')).toBeOnTheScreen();
  });
});

describe('elenco', () => {
  it('mostra per linea i prossimi due orari, già ordinati, con minuti e camminata', async () => {
    await open();
    await flush();
    const cards = screen.getAllByTestId(/^transit-option:/);
    expect(cards).toHaveLength(2);
    // Il bus (si fa in tempo, fra 5 min) viene prima del tram (la prima corsa è persa).
    expect(within(cards[0]).getByText('Bus 101 verso Mondello')).toBeOnTheScreen();
    expect(within(cards[0]).getByText('Fermata Piazza Ruggero Settimo · 4 min a piedi · 320 m')).toBeOnTheScreen();
    expect(within(cards[0]).getByText('14:05')).toBeOnTheScreen();
    expect(within(cards[0]).getByText('tra 5 min')).toBeOnTheScreen();
    expect(within(cards[0]).getByText('14:17')).toBeOnTheScreen();
    expect(within(cards[0]).queryByText('13:57')).toBeNull(); // la corsa già passata non c'è
    expect(within(cards[1]).getByText('Tram 1 verso Notarbartolo')).toBeOnTheScreen();
    expect(within(cards[1]).getByText('14:02')).toBeOnTheScreen();
    expect(within(cards[1]).getByText(/Troppo presto per arrivarci a piedi/)).toBeOnTheScreen();
  });

  it('ogni orario è un pulsante con etichetta completa per i lettori di schermo', async () => {
    await open();
    await flush();
    expect(screen.getByLabelText('Bus 101 verso Mondello, parte alle 14:05, tra 5 minuti. Mostra la fermata sulla mappa.')).toBeOnTheScreen();
  });

  it('il «tra X minuti» si aggiorna da solo; le corse passate escono', async () => {
    await open();
    await flush();
    expect(screen.getByText('tra 5 min')).toBeOnTheScreen();
    await act(async () => {
      jest.setSystemTime(minutes(3) - 15_000);
      jest.advanceTimersByTime(15_000);
    });
    expect(screen.getByText('tra 2 min')).toBeOnTheScreen();
    await act(async () => {
      jest.setSystemTime(minutes(6) - 15_000);
      jest.advanceTimersByTime(15_000);
    });
    // Il bus delle 14:05 è partito: resta quello delle 14:17 (ora «tra 11 min»).
    expect(screen.queryByText('14:05')).toBeNull();
    expect(screen.getByText('tra 11 min')).toBeOnTheScreen();
  });

  it('mostra l’attribuzione AMAT e dice che gli orari non sono in tempo reale', async () => {
    await open();
    await flush();
    expect(screen.getByTestId('transit-attribution')).toHaveTextContent('AMAT Palermo / Comune di Palermo');
    expect(screen.getByText(/non in tempo reale/)).toBeOnTheScreen();
  });

  it('non ricarica più di una volta al minuto quando le corse finiscono', async () => {
    const raw = rawResponse() as { options: { departures: unknown[] }[] };
    raw.options = [raw.options[1]];
    raw.options[0].departures = [{ time: '14:05', epochMs: minutes(5), tripId: 'solo' }];
    callMock.mockResolvedValue(raw);
    await open();
    await flush();
    expect(callMock).toHaveBeenCalledTimes(1);
    // Dopo la partenza non ne restano: ricarica, ma solo se è passato almeno un minuto dall'ultima.
    await act(async () => {
      jest.setSystemTime(minutes(6) - 15_000);
      jest.advanceTimersByTime(15_000);
    });
    await flush();
    expect(callMock).toHaveBeenCalledTimes(2);
    await act(async () => {
      jest.setSystemTime(minutes(6) + 15_000);
      jest.advanceTimersByTime(15_000);
    });
    await flush();
    expect(callMock).toHaveBeenCalledTimes(2);
  });
});

describe('ripiego Google Maps', () => {
  const OWN_ORIGIN = 'origin=38.1155,13.3612';

  it('feed scaduto: niente orari e un pulsante che apre Google Maps sui mezzi pubblici, con la posizione', async () => {
    const raw = rawResponse() as { feed: { expired: boolean } };
    raw.feed.expired = true;
    callMock.mockResolvedValue(raw);
    await open();
    await flush();
    expect(screen.getByText(/non sono più aggiornati/)).toBeOnTheScreen();
    expect(screen.queryByText('14:05')).toBeNull();
    await press('transit-how-to');
    // Su iOS prima l'app Google Maps (mai Apple Maps)…
    expect(Linking.openURL).toHaveBeenCalledTimes(1);
    expect(Linking.openURL).toHaveBeenCalledWith('comgooglemaps://?daddr=38.1203,13.3573&saddr=38.1155,13.3612&directionsmode=transit');
  });

  it('se l’app Google Maps non c’è si apre il browser, con origine solo se si ha la posizione', async () => {
    const raw = rawResponse() as { feed: { expired: boolean } };
    raw.feed.expired = true;
    callMock.mockResolvedValue(raw);
    (Linking.openURL as jest.Mock).mockRejectedValueOnce(new Error('no app'));
    await open();
    await flush();
    await press('transit-how-to');
    expect(Linking.openURL).toHaveBeenLastCalledWith(`https://www.google.com/maps/dir/?api=1&${OWN_ORIGIN}&destination=38.1203,13.3573&travelmode=transit`);
  });

  it('partendo dal centro (nessuna posizione data) non manda l’origine', async () => {
    permission.mockResolvedValue('denied');
    callMock.mockResolvedValue({ ...(rawResponse() as object), options: [] });
    await open();
    await flush();
    await press('origin:center');
    await press('transit-how-to');
    expect(Linking.openURL).toHaveBeenCalledWith('comgooglemaps://?daddr=38.1203,13.3573&directionsmode=transit');
  });

  it('orari di più di due mesi fa (stale): niente orari AMAT, Google Maps', async () => {
    const raw = rawResponse() as { feed: Record<string, unknown> };
    raw.feed = { ...raw.feed, publishedAt: '2026-09-01', stale: true };
    callMock.mockResolvedValue(raw);
    await open();
    await flush();
    expect(screen.getByText(/più di due mesi fa/)).toBeOnTheScreen();
    expect(screen.queryByText('14:05')).toBeNull();
    expect(screen.getByTestId('transit-how-to')).toBeOnTheScreen();
  });

  it('un backend che non segna `stale` ma manda una data vecchia è trattato lo stesso come stale', async () => {
    const raw = rawResponse() as { feed: Record<string, unknown> };
    raw.feed = { ...raw.feed, publishedAt: '2026-09-01' };
    delete raw.feed.stale;
    callMock.mockResolvedValue(raw);
    await open();
    await flush();
    expect(screen.queryByText('14:05')).toBeNull();
    expect(screen.getByTestId('transit-how-to')).toBeOnTheScreen();
  });

  it('con una fonte valida si mostrano quelle opzioni e non il ripiego (treno in tempo reale)', async () => {
    const raw = rawResponse() as Record<string, unknown>;
    const fresh = { version: 't', validFrom: '', validTo: '', expired: false, publishedAt: '2026-12-01', stale: false };
    callMock.mockResolvedValue({
      ...raw,
      feeds: { amat: { ...(raw.feed as object), stale: true, publishedAt: '2026-01-01' }, trenitalia: fresh },
      options: [
        ...(raw.options as unknown[]),
        {
          source: 'trenitalia',
          stop: { id: 'TR1', name: 'Palermo Centrale', lat: 38.1103, lng: 13.3665, walkMeters: 200 },
          route: { id: 'R', shortName: 'R', longName: 'Regionale', type: 'train' },
          headsign: 'Cefalù',
          departures: [{ time: '14:10', epochMs: minutes(10), tripId: 'train-a', realtime: true, delayMin: 4 }, { time: '14:40', epochMs: minutes(40), tripId: 'train-b', realtime: true, delayMin: 0 }],
          path: [],
        },
      ],
      attribution: 'AMAT Palermo / Comune di Palermo · Trenitalia',
    });
    await open();
    await flush();
    expect(screen.queryByTestId('transit-how-to')).toBeNull();
    const cards = screen.getAllByTestId(/^transit-option:/);
    expect(cards).toHaveLength(1);
    expect(within(cards[0]).getByText('Treno R verso Cefalù')).toBeOnTheScreen();
    expect(within(cards[0]).getByText('+4 min')).toBeOnTheScreen();
    expect(within(cards[0]).getByText('in orario')).toBeOnTheScreen();
    // «tra X minuti» sull'orario effettivo: 14:10 + 4 min di ritardo = fra 14 minuti.
    expect(within(cards[0]).getByText('tra 14 min')).toBeOnTheScreen();
    expect(screen.getByLabelText(/Treno R verso Cefalù, parte alle 14:10, tra 14 minuti, 4 minuti di ritardo/)).toBeOnTheScreen();
    expect(screen.getByTestId('transit-attribution')).toHaveTextContent('AMAT Palermo / Comune di Palermo · Trenitalia');
  });

  it('nessuna opzione: stesso ripiego', async () => {
    callMock.mockResolvedValue({ ...(rawResponse() as object), options: [] });
    await open();
    await flush();
    expect(screen.getByText(/Non troviamo partenze vicine verso Teatro Massimo/)).toBeOnTheScreen();
    expect(screen.getByTestId('transit-how-to')).toBeOnTheScreen();
  });

  it('se entro 500 m non parte nulla riprova una volta entro un chilometro', async () => {
    callMock.mockResolvedValueOnce({ ...(rawResponse() as object), options: [] });
    await open();
    await flush();
    expect(callMock.mock.calls.map(([, data]) => (data as { radiusM: number }).radiusM)).toEqual([500, 1000]);
    expect(screen.getByText('Da prendere qui vicino')).toBeOnTheScreen();
  });

  it('errore del backend (per esempio non ancora pubblicato): riprova e Come arrivare', async () => {
    callMock.mockRejectedValueOnce(new ApiError('unavailable'));
    await open();
    await flush();
    expect(screen.getByTestId('transit-error')).toBeOnTheScreen();
    expect(screen.getByTestId('transit-how-to')).toBeOnTheScreen();
    // «Riprova» richiama davvero il backend.
    await fireEvent.press(screen.getByLabelText('Riprova'));
    await flush();
    expect(callMock).toHaveBeenCalledTimes(2);
    expect(screen.getByText('Da prendere qui vicino')).toBeOnTheScreen();
  });

  it('fuori Palermo (invalid-argument): invita a scegliere un altro punto, senza Come arrivare in corallo', async () => {
    callMock.mockRejectedValueOnce(new ApiError('invalid-argument'));
    await open();
    await flush();
    expect(screen.getByTestId('transit-outside')).toBeOnTheScreen();
    expect(screen.queryByTestId('transit-how-to')).toBeNull();
  });

  it('una risposta senza ossatura è un errore, non una schermata vuota', async () => {
    callMock.mockResolvedValue({ foo: 1 });
    await open();
    await flush();
    expect(screen.getByTestId('transit-error')).toBeOnTheScreen();
  });
});

describe('fermata più vicina', () => {
  const previewHtml = () => screen.getByTestId('webview', { includeHiddenElements: true }).props.source.html as string;

  it('è in cima all’elenco, sulla mappa con «Tu», anche se un’altra linea parte prima', async () => {
    await open();
    await flush();
    const config = configOf(previewHtml());
    expect(config).toMatchObject({ mode: 'stop', dragging: false });
    expect(config.stop).toEqual({
      origin: { lat: 38.1155, lng: 13.3612 },
      originLabel: 'Tu',
      stop: { name: 'Piazza Ruggero Settimo', lat: 38.1218, lng: 13.3578 },
      color: '#ffd200',
      rail: false,
      interactive: false,
    });
    const card = screen.getByTestId('transit-nearest');
    expect(card.props.accessibilityLabel).toBe('Piazza Ruggero Settimo, 4 minuti a piedi, 320 metri. Linee: Bus 101');
    expect(within(card).getByText('4 min a piedi · 320 m')).toBeOnTheScreen();
  });

  it('il tocco apre la mappa grande, che si può muovere, e si chiude', async () => {
    await open();
    await flush();
    await press('transit-nearest');
    const sheet = within(screen.getByTestId('transit-stop-sheet'));
    expect(sheet.getByText('Fermata Piazza Ruggero Settimo')).toBeOnTheScreen();
    expect(configOf(sheet.getByTestId('webview').props.source.html as string)).toMatchObject({ mode: 'stop', dragging: true, controls: true });
    await press('sheet-close');
    expect(screen.queryByTestId('transit-stop-sheet')).toBeNull();
  });

  it('senza partenze da mostrare non c’è', async () => {
    callMock.mockResolvedValue({ ...(rawResponse() as object), options: [] });
    await open();
    await flush();
    expect(screen.queryByTestId('transit-nearest')).toBeNull();
  });
});

describe('mappa al tocco di un orario', () => {
  const openMap = async () => {
    await open();
    await flush();
    await press('departure:bus-a');
    return configOf(screen.getByTestId('webview').props.source.html as string);
  };

  it('apre la mappa con fermata, percorso, colore, camminate e meta', async () => {
    const config = await openMap();
    expect(screen.getByTestId('transit-route-sheet')).toBeOnTheScreen();
    expect(config.mode).toBe('route');
    expect(config.route).toEqual({
      origin: { lat: 38.1155, lng: 13.3612 },
      originLabel: 'Tu',
      stop: { name: 'Piazza Ruggero Settimo', lat: 38.1218, lng: 13.3578 },
      toStop: { name: 'Teatro Massimo', lat: 38.1205, lng: 13.3575 },
      destination: DESTINATION,
      path: [[38.1218, 13.3578], [38.1211, 13.3576], [38.1205, 13.3575]],
      color: '#ffd200',
      rail: false,
      animate: true,
      attribution: 'AMAT Palermo / Comune di Palermo',
    });
  });

  it('sotto la mappa il percorso è anche a parole, con l’attribuzione', async () => {
    await openMap();
    expect(screen.getByText('A piedi per 320 m (circa 4 min) fino alla fermata Piazza Ruggero Settimo')).toBeOnTheScreen();
    expect(screen.getByText('Bus 101 verso Mondello, parte alle 14:05')).toBeOnTheScreen();
    expect(screen.getByText('Scendi a Teatro Massimo, arrivo alle 14:09')).toBeOnTheScreen();
    expect(screen.getByText('A piedi per 60 m (circa 1 min) fino a Teatro Massimo')).toBeOnTheScreen();
    expect(screen.getByTestId('transit-attribution-sheet')).toHaveTextContent('AMAT Palermo / Comune di Palermo');
  });

  it('con «riduci movimento» niente volo né pulsazione', async () => {
    mockMotion.reduce = true;
    const config = await openMap();
    expect(config.route.animate).toBe(false);
  });

  it('si chiude e si torna all’elenco', async () => {
    await openMap();
    await press('sheet-close');
    expect(screen.queryByTestId('transit-route-sheet')).toBeNull();
    expect(screen.getByText('Da prendere qui vicino')).toBeOnTheScreen();
  });

  it('un tram senza colore valido usa il colore di riserva', async () => {
    const raw = rawResponse() as { options: { route: { color?: string } }[] };
    raw.options[0].route.color = 'blu';
    callMock.mockResolvedValue(raw);
    await open();
    await flush();
    await press('departure:tram-b');
    expect(configOf(screen.getByTestId('webview').props.source.html as string).route.color).toBe('#1C63C4');
  });
});
