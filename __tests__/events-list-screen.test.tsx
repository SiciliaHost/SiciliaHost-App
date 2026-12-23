// La scheda Eventi montata davvero (backend finto): primo piano, filtri, calendario, mappa e pagine.
import { render, screen, userEvent, within } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { ApiError, listEvents } from '@/api';
import { EventsScreen } from '@/features/events/list/EventsScreen';
import { I18nProvider } from '@/i18n';

import { makeEvent } from './fixtures/events';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush, replace: jest.fn(), back: jest.fn() }) }));
jest.mock('@/api', () => {
  const errors = jest.requireActual('@/api/errors');
  return { ...errors, listEvents: jest.fn() };
});
// Il foglio (Modal) aspetta le misure native dell'area sicura: nei test si usa quella finta della libreria.
jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default);
jest.setTimeout(30_000);

const events = jest.mocked(listEvents);
// Martedì 1 dicembre 2026, mezzogiorno a Roma. Il weekend è 4–6 dicembre.
const NOW = Date.parse('2026-12-01T12:00:00+01:00');
const at = (day: string, hour = '21:00') => Date.parse(`${day}T${hour}:00+01:00`);
const evening = (id: string, title: string, day: string, extra = {}) =>
  makeEvent({ id, title: { it: title }, startAt: at(day), endAt: at(day, '23:30'), ...extra });
const wrap = (ui: ReactNode) => <I18nProvider deviceTags={['it']}>{ui}</I18nProvider>;
const press = (name: string | RegExp) => userEvent.press(screen.getByRole('button', { name }));
const checkbox = (name: string) => screen.getByRole('checkbox', { name });
// I filtri stanno in un foglio solo: si apre, si sceglie, si chiude.
const openFilters = () => press(/^Filtri/);
const closeFilters = () => press('Chiudi');
const toggle = async (...names: string[]) => {
  await openFilters();
  for (const name of names) await userEvent.press(checkbox(name));
  await closeFilters();
};
const sheet = () => within(screen.getByTestId('events-sheet'));

const list = [
  evening('stasera', 'Concerto di stasera', '2026-12-01', { genres: ['musica'], priceInfo: '15 €' }),
  evening('domani', 'Teatro di domani', '2026-12-02', { genres: ['teatro-spettacolo'], priceInfo: 'Ingresso libero' }),
  evening('sabato', 'Mercatino del sabato', '2026-12-05', { genres: ['mercati'], priceInfo: 'Gratis' }),
  evening('lunedi', 'Jazz del lunedì', '2026-12-14', { genres: ['musica'], priceInfo: '10 €' }),
  evening('vecchio', 'Evento passato', '2026-11-10', { genres: ['musica'] }),
];

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Date, 'now').mockReturnValue(NOW);
  events.mockResolvedValue(list);
});
afterEach(() => jest.restoreAllMocks());

const open = async () => {
  await render(wrap(<EventsScreen />));
  await screen.findByText('Eventi a Palermo');
  await screen.findByRole('button', { name: /^Oggi, 21:00, Concerto di stasera/ });
};

describe('scheda Eventi', () => {
  it('titolo, primo piano e filtri; i finiti non ci sono, la casella di ricerca nemmeno', async () => {
    await open();
    expect(screen.getByTestId('route:(tabs)/eventi')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Eventi a Palermo' })).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'In primo piano' })).toBeOnTheScreen();
    expect(screen.getByTestId('featured-events')).toBeOnTheScreen();
    expect(screen.queryByText('Evento passato')).toBeNull();
    expect(screen.queryByLabelText('Cerca eventi')).toBeNull();
    // Fuori restano pulsante dei filtri e vista; le scelte stanno nel foglio.
    expect(screen.getByRole('button', { name: 'Filtri' })).toBeOnTheScreen();
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(screen.queryByTestId('events-active-filters')).toBeNull();
    await openFilters();
    expect(sheet().getByRole('button', { name: 'Date' })).toBeOnTheScreen();
    for (const name of ['Solo gratis', 'Solo oggi', 'Solo domani', 'Questo weekend']) expect(checkbox(name)).toBeOnTheScreen();
    // Una sola chiamata: i filtri lavorano sul telefono.
    expect(events).toHaveBeenCalledTimes(1);
  });

  it('gli eventi del primo piano non si ripetono nell’elenco', async () => {
    await open();
    expect(screen.getByRole('header', { name: 'Altri eventi' })).toBeOnTheScreen();
    // Concerto e teatro stanno nello slider (una scheda sola); il resto nell’elenco.
    expect(screen.getAllByRole('button', { name: /Concerto di stasera/ })).toHaveLength(1);
    expect(screen.getByRole('button', { name: /^Jazz del lunedì/ })).toBeOnTheScreen();
  });

  it('la categoria si sceglie nel foglio con le sole categorie che hanno eventi', async () => {
    await open();
    await openFilters();
    expect(sheet().getByRole('button', { name: 'Musica (2)' })).toBeOnTheScreen();
    expect(sheet().getByRole('button', { name: 'Mercati (1)' })).toBeOnTheScreen();
    expect(sheet().queryByRole('button', { name: /^Famiglia/ })).toBeNull();
    await userEvent.press(sheet().getByRole('button', { name: 'Mercati (1)' }));
    await userEvent.press(sheet().getByRole('button', { name: 'Mostra 1 evento' }));
    expect(screen.queryByTestId('events-sheet')).toBeNull();
    expect(screen.getByRole('button', { name: 'Filtri (1)' })).toBeOnTheScreen();
    // Con un filtro acceso l’elenco dice quanti sono e mostra tutto ciò che corrisponde.
    expect(screen.getByRole('header', { name: '1 evento' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: /^Mercatino del sabato/ })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /Jazz del lunedì/ })).toBeNull();
    expect(screen.queryByTestId('featured-events')).toBeOnTheScreen();
    await press('Togli il filtro Mercati');
    expect(screen.getByRole('header', { name: 'Altri eventi' })).toBeOnTheScreen();
    expect(screen.queryByTestId('events-active-filters')).toBeNull();
  });

  it('«Solo gratis» si combina con «Solo domani»; oggi, domani e weekend si escludono', async () => {
    await open();
    await openFilters();
    await userEvent.press(checkbox('Solo gratis'));
    expect(checkbox('Solo gratis')).toBeChecked();
    expect(sheet().getByRole('button', { name: 'Mostra 2 eventi' })).toBeOnTheScreen();
    await userEvent.press(checkbox('Solo domani'));
    expect(sheet().getByRole('button', { name: 'Mostra 1 evento' })).toBeOnTheScreen();
    await closeFilters();
    expect(screen.getByRole('button', { name: /^Domani, 20:30|^Teatro di domani/ })).toBeOnTheScreen();
    await openFilters();
    await userEvent.press(checkbox('Questo weekend'));
    expect(checkbox('Questo weekend')).toBeChecked();
    expect(checkbox('Solo domani')).not.toBeChecked();
    expect(checkbox('Solo gratis')).toBeChecked();
    await closeFilters();
    expect(screen.getByRole('button', { name: /^Mercatino del sabato/ })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Filtri (2)' })).toBeOnTheScreen();
    // Toccare di nuovo lo spegne.
    await openFilters();
    await userEvent.press(checkbox('Questo weekend'));
    expect(checkbox('Questo weekend')).not.toBeChecked();
  });

  it('il calendario nel foglio: un giorno scelto vale subito e toglie oggi/domani/weekend', async () => {
    await open();
    await openFilters();
    await userEvent.press(checkbox('Solo oggi'));
    await userEvent.press(sheet().getByRole('button', { name: 'Date' }));
    expect(sheet().getByText('Tocca un giorno. Per più giorni, tocca poi l’ultimo.')).toBeOnTheScreen();
    await userEvent.press(sheet().getByTestId('day-2026-12-05'));
    expect(checkbox('Solo oggi')).not.toBeChecked();
    expect(sheet().getByRole('button', { name: 'Date: 5 dic' })).toBeOnTheScreen();
    await userEvent.press(sheet().getByRole('button', { name: 'Mostra 1 evento' }));
    expect(screen.getByRole('button', { name: 'Togli il filtro 5 dic' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: /^Mercatino del sabato/ })).toBeOnTheScreen();
    // Scegliere «Solo domani» toglie le date.
    await toggle('Solo domani');
    expect(screen.queryByRole('button', { name: 'Togli il filtro 5 dic' })).toBeNull();
  });

  it('il calendario: un intervallo; la pillola lo toglie', async () => {
    await open();
    await openFilters();
    await userEvent.press(sheet().getByRole('button', { name: 'Date' }));
    await userEvent.press(sheet().getByTestId('day-2026-12-02'));
    await userEvent.press(sheet().getByTestId('day-2026-12-14'));
    await userEvent.press(sheet().getByRole('button', { name: 'Mostra 3 eventi' }));
    expect(screen.getByRole('header', { name: '3 eventi' })).toBeOnTheScreen();
    await press('Togli il filtro 2 dic – 14 dic');
    expect(screen.getByRole('header', { name: 'Altri eventi' })).toBeOnTheScreen();
  });

  it('«Azzera» li toglie tutti, dal foglio, dalle pillole e dall’elenco vuoto', async () => {
    await open();
    await toggle('Solo gratis', 'Solo oggi');
    expect(screen.getByRole('header', { name: 'Nessun evento con questi filtri.' })).toBeOnTheScreen();
    await press('Azzera filtri');
    expect(screen.getByRole('header', { name: 'Altri eventi' })).toBeOnTheScreen();

    await toggle('Solo gratis');
    await userEvent.press(within(screen.getByTestId('events-active-filters')).getByRole('button', { name: 'Azzera' }));
    expect(screen.queryByTestId('events-active-filters')).toBeNull();

    await openFilters();
    await userEvent.press(checkbox('Solo gratis'));
    await userEvent.press(sheet().getByRole('button', { name: 'Azzera' }));
    expect(checkbox('Solo gratis')).not.toBeChecked();
    expect(sheet().getByRole('button', { name: 'Azzera' })).toBeDisabled();
  });

  it('una scheda porta al dettaglio', async () => {
    await open();
    await userEvent.press(screen.getByRole('button', { name: /^Jazz del lunedì/ }));
    expect(mockPush).toHaveBeenCalledWith('/eventi/lunedi');
  });

  it('senza eventi invita a proporne uno', async () => {
    events.mockResolvedValue([]);
    await render(wrap(<EventsScreen />));
    await press('Proponilo qui');
    expect(mockPush).toHaveBeenCalledWith('/eventi/proponi');
  });

  it('errore con «riprova»; durante il caricamento il testID c’è', async () => {
    events.mockRejectedValueOnce(new ApiError('network')).mockResolvedValueOnce(list);
    await render(wrap(<EventsScreen />));
    expect(screen.getByTestId('route:(tabs)/eventi')).toBeOnTheScreen();
    expect(await screen.findByText('Connessione assente. Controlla la rete e riprova.')).toBeOnTheScreen();
    await press('Riprova');
    expect(await screen.findByText('Concerto di stasera')).toBeOnTheScreen();
  });
});

describe('pagine da 10', () => {
  // 23 eventi dal 10 dicembre in poi: nessuno è «in primo piano».
  const many = Array.from({ length: 23 }, (_, i) =>
    evening(`e${String(i + 1).padStart(2, '0')}`, `Evento ${String(i + 1).padStart(2, '0')}`, new Date(Date.UTC(2026, 11, 10 + i)).toISOString().slice(0, 10))
  );
  const cards = () => screen.getAllByRole('button', { name: /^Evento \d\d/ }).map((card) => /^Evento \d\d/.exec(card.props.accessibilityLabel)![0]);

  it('al massimo dieci per pagina, con «Prossimi 10» e «Precedenti»', async () => {
    events.mockResolvedValue(many);
    await render(wrap(<EventsScreen />));
    await screen.findByText('Evento 01');
    expect(screen.queryByTestId('featured-events')).toBeNull();
    expect(cards()).toHaveLength(10);
    expect(screen.getByRole('header', { name: 'Tutti gli eventi' })).toBeOnTheScreen();
    expect(screen.getByText('Pagina 1 di 3')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Precedenti' })).toBeDisabled();

    await press('Prossimi 10');
    expect(cards()[0]).toBe('Evento 11');
    expect(cards()).toHaveLength(10);
    expect(screen.getByText('Pagina 2 di 3')).toBeOnTheScreen();

    await press('Prossimi 3');
    expect(cards()).toEqual(['Evento 21', 'Evento 22', 'Evento 23']);
    expect(screen.getByRole('button', { name: /^Prossimi/ })).toBeDisabled();

    await press('Precedenti');
    expect(cards()[0]).toBe('Evento 11');
  });

  it('cambiando un filtro si riparte dalla prima pagina', async () => {
    events.mockResolvedValue(many);
    await render(wrap(<EventsScreen />));
    await screen.findByText('Evento 01');
    await press('Prossimi 10');
    await toggle('Solo gratis');
    expect(screen.queryByText('Pagina 2 di 3')).toBeNull();
    expect(screen.getByRole('header', { name: 'Nessun evento con questi filtri.' })).toBeOnTheScreen();
  });

  it('una sola pagina non ha pulsanti', async () => {
    await open();
    expect(screen.queryByRole('button', { name: /^Prossimi/ })).toBeNull();
    expect(screen.queryByText(/^Pagina /)).toBeNull();
  });
});

describe('mappa', () => {
  const placed = list.map((event) => (event.id === 'sabato' ? { ...event, coordinates: { lat: 38.12, lng: 13.36 } } : event));

  it('solo gli eventi con posizione, e i filtri valgono anche qui', async () => {
    events.mockResolvedValue(placed);
    await open();
    await userEvent.press(screen.getByRole('tab', { name: 'Mappa' }));
    expect(screen.getByLabelText('Mappa degli eventi')).toBeOnTheScreen();
    expect(screen.getByText('3 eventi non hanno una posizione e sono solo nell\'elenco')).toBeOnTheScreen();
    expect(screen.getByText('Tocca un punto per vedere l’evento.')).toBeOnTheScreen();
    // Con «Solo gratis» restano il teatro (senza posizione) e il mercato (con).
    await toggle('Solo gratis');
    expect(screen.getByText('1 evento non ha una posizione ed è solo nell\'elenco')).toBeOnTheScreen();
    expect(screen.getByText('2 eventi')).toBeOnTheScreen();
    // Solo oggi: nessun evento filtrato ha una posizione.
    await press('Togli il filtro Solo gratis');
    await toggle('Solo oggi');
    expect(screen.queryByLabelText('Mappa degli eventi')).toBeNull();
    expect(screen.getByText('Nessuno di questi eventi ha un punto sulla mappa')).toBeOnTheScreen();
    await press('Vedi l’elenco');
    expect(screen.getByRole('tab', { name: 'Elenco' })).toBeSelected();
    expect(screen.getByRole('header', { name: '1 evento' })).toBeOnTheScreen();
  });

  it('senza nessun evento con posizione lo dice chiaramente', async () => {
    await open();
    await userEvent.press(screen.getByRole('tab', { name: 'Mappa' }));
    expect(screen.getByText('Nessuno di questi eventi ha un punto sulla mappa')).toBeOnTheScreen();
    expect(screen.getByTestId('route:(tabs)/eventi')).toBeOnTheScreen();
  });
});
