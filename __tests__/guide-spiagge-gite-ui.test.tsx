// Interfaccia di «Spiagge» e «Gite in un giorno» dentro il guscio della Guida: filtri, schede,
// «Come arrivare», fonti, stato aperto/chiuso.
import { render, screen, userEvent, within } from '@testing-library/react-native';
import { Linking } from 'react-native';
import type { ReactNode } from 'react';

import { I18nProvider } from '@/i18n';
import { TripsBody } from '@/features/guide/worlds/gite/ui';
import { BeachesBody, extraLinks, formatIsoDate, hostOf, latestVerified, oneSourcePerHost, uniqueLinks, uniqueSources } from '@/features/guide/worlds/spiagge/ui';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }), useLocalSearchParams: () => ({}) }));
// Una scheda finta per la spiaggia collegata a Bagheria: il collegamento non dipende dai dati veri.
jest.mock('@/features/guide/catalog/outside.generated.json', () => [
  { id: 'capo-zafferano', name: 'Capo Zafferano', category: 'beach', zone: 'Aspra', coordinates: { lat: 38.11, lng: 13.54 }, coordinatesSource: 'https://www.wikidata.org/wiki/Q1', tags: [], visitMinutes: 60, summary: { it: 'x', en: 'x', fr: 'x', pl: 'x' }, photo: null, gallery: [], wikipedia: 'https://it.wikipedia.org/wiki/X', wikidata: 'Q1', checkedAt: '2026-12-23' },
]);

// Otto schede luogo per volta: sotto carico (tutta la suite in parallelo) 5 s non bastano.
jest.setTimeout(30000);
// Il foglio (Modal) aspetta le misure native dell'area sicura: nei test si usa quella finta della libreria.
jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default);

// I filtri stanno nel foglio: si apre, si tocca, si chiude.
const choose = async (...names: string[]) => {
  await userEvent.press(screen.getByRole('button', { name: /^Filtri/ }));
  for (const name of names) await userEvent.press(screen.getByRole('button', { name }));
  await userEvent.press(screen.getByRole('button', { name: 'Chiudi' }));
};
const resetFromPills = async (testID: string) => userEvent.press(within(screen.getByTestId(testID)).getByRole('button', { name: 'Azzera' }));

const wrap = (ui: ReactNode, tag = 'it') => <I18nProvider deviceTags={[tag]}>{ui}</I18nProvider>;
// Martedì 1 dicembre 2026, 12:00 a Roma / 03:00.
const NOON = new Date('2026-12-01T11:00:00Z');
const NIGHT = new Date('2026-12-01T02:00:00Z');

const card = (id: string) => within(screen.getByTestId(id));

describe('format', () => {
  it('data, host e doppioni', () => {
    expect(formatIsoDate('2026-12-01')).toBe('01/12/2026');
    expect(formatIsoDate('boh')).toBe('boh');
    expect(hostOf('https://www.riservazingaro.it/gli-itinerari/')).toBe('riservazingaro.it');
    expect(hostOf('http://amat.pa.it?x=1')).toBe('amat.pa.it');
    expect(
      uniqueLinks([
        { url: 'https://a.it', label: 'site' },
        { url: 'https://a.it', label: 'timetable' },
      ])
    ).toHaveLength(1);
    const sources = uniqueSources([
      { url: 'https://w.it', kind: 'reference', verifiedAt: '2026-11-01' },
      { url: 'https://w.it', kind: 'reference', verifiedAt: '2026-12-01' },
      { url: 'https://o.it', kind: 'official', verifiedAt: '2026-12-01' },
    ]);
    expect(sources.map((s) => s.url)).toEqual(['https://o.it', 'https://w.it']);
    expect(sources[1].verifiedAt).toBe('2026-12-01');
    expect(latestVerified(sources)).toBe('2026-12-01');
    expect(oneSourcePerHost([...sources, { url: 'https://o.it/altra', kind: 'official', verifiedAt: '2026-12-01' }])).toHaveLength(2);
    expect(
      extraLinks([{ url: 'https://a.it', label: 'site' }], [{ mode: 'bus', lines: [], operator: 'X', check: { url: 'https://a.it', label: 'timetable' }, sources: [] }])
    ).toEqual([]);
  });
});

describe('BeachesBody', () => {
  it('mostra tutte le spiagge e il conteggio', async () => {
    await render(wrap(<BeachesBody now={NOON} />));
    expect(screen.getByText('8 spiagge')).toBeOnTheScreen();
    expect(screen.getByTestId('beach-mondello')).toBeOnTheScreen();
  });

  it('ogni scheda ha «Mappa e come arrivare» e la fonte, dalla scheda luogo della guida', async () => {
    await render(wrap(<BeachesBody now={NOON} />));
    expect(card('beach-mondello').getByRole('button', { name: 'Mappa e come arrivare' })).toBeOnTheScreen();
    expect(card('beach-mondello').getByText(/Fonte: it\.wikipedia\.org · verificato il 1 dicembre 2026/)).toBeOnTheScreen();
  });

  it('il filtro «Ciottoli» lascia solo lo Zingaro; la pillola si toglie', async () => {
    await render(wrap(<BeachesBody now={NOON} />));
    expect(screen.queryByRole('button', { name: 'Ciottoli' })).toBeNull();
    await userEvent.press(screen.getByRole('button', { name: 'Filtri' }));
    const sheet = within(screen.getByTestId('beaches-sheet'));
    await userEvent.press(sheet.getByRole('button', { name: 'Ciottoli' }));
    expect(sheet.getByRole('button', { name: 'Ciottoli' }).props.accessibilityState).toMatchObject({ selected: true });
    await userEvent.press(sheet.getByRole('button', { name: 'Mostra 1 spiaggia' }));
    expect(screen.queryByTestId('beaches-sheet')).toBeNull();
    expect(screen.getByText('1 spiaggia')).toBeOnTheScreen();
    expect(screen.getByTestId('beach-zingaro')).toBeOnTheScreen();
    expect(screen.queryByTestId('beach-mondello')).toBeNull();
    expect(screen.getByRole('button', { name: 'Filtri (1)' })).toBeOnTheScreen();
    await userEvent.press(screen.getByRole('button', { name: 'Togli il filtro Ciottoli' }));
    expect(screen.getByText('8 spiagge')).toBeOnTheScreen();
  });

  it('«Azzera», dal foglio e dalle pillole, toglie tutti i filtri', async () => {
    await render(wrap(<BeachesBody now={NOON} />));
    await choose('Sabbia', 'In una riserva');
    expect(screen.getByRole('button', { name: 'Filtri (2)' })).toBeOnTheScreen();
    await resetFromPills('beaches-active-filters');
    expect(screen.getByText('8 spiagge')).toBeOnTheScreen();

    await userEvent.press(screen.getByRole('button', { name: 'Filtri' }));
    await userEvent.press(screen.getByRole('button', { name: 'Ciottoli' }));
    await userEvent.press(within(screen.getByTestId('beaches-sheet')).getByRole('button', { name: 'Azzera' }));
    await userEvent.press(screen.getByRole('button', { name: 'Chiudi' }));
    expect(screen.getByText('8 spiagge')).toBeOnTheScreen();
    expect(screen.queryByTestId('beaches-active-filters')).toBeNull();
  });

  it('una combinazione senza risultati mostra lo stato vuoto con la via d\'uscita', async () => {
    await render(wrap(<BeachesBody now={NOON} />));
    await choose('Ciottoli', 'In treno');
    expect(screen.getByText('Nessuna spiaggia con questi filtri.')).toBeOnTheScreen();
    await userEvent.press(screen.getByRole('button', { name: 'Azzera i filtri' }));
    expect(screen.getByText('8 spiagge')).toBeOnTheScreen();
  });

  it('i filtri sui mezzi sono esclusivi', async () => {
    await render(wrap(<BeachesBody now={NOON} />));
    await userEvent.press(screen.getByRole('button', { name: 'Filtri' }));
    await userEvent.press(screen.getByRole('button', { name: 'In treno' }));
    await userEvent.press(screen.getByRole('button', { name: 'Solo in auto' }));
    expect(screen.getByRole('button', { name: 'In treno' }).props.accessibilityState).toMatchObject({ selected: false });
    await userEvent.press(screen.getByRole('button', { name: 'Chiudi' }));
    expect(screen.getByText('2 spiagge')).toBeOnTheScreen();
  });

  it('«Come arrivare» a Mondello mostra le linee AMAT e il rimando al sito, senza orari inventati', async () => {
    await render(wrap(<BeachesBody now={NOON} />));
    await userEvent.press(within(screen.getByTestId('beach-mondello')).getByRole('button', { name: 'Come arrivare' }));
    expect(card('beach-mondello').getByText(/Autobus · AMAT · Linee 806, 704/)).toBeOnTheScreen();
    expect(card('beach-mondello').getByRole('button', { name: 'Orari e avvisi' })).toBeOnTheScreen();
    expect(within(screen.getByTestId('beach-mondello')).queryByText(/[0-9]{1,2}:[0-9]{2}/)).toBeNull();
  });

  it('lo Zingaro è aperto a mezzogiorno (orari ufficiali 8–16)', async () => {
    await render(wrap(<BeachesBody now={NOON} />));
    expect(card('beach-zingaro').getByText(/Aperto fino alle 16:00/)).toBeOnTheScreen();
  });

  it('lo Zingaro è chiuso di notte', async () => {
    await render(wrap(<BeachesBody now={NIGHT} />));
    expect(card('beach-zingaro').getByText(/Chiuso/)).toBeOnTheScreen();
  });

  it('lo Zingaro dice sentieri ufficiali, giornata intera e niente mezzi pubblici', async () => {
    await render(wrap(<BeachesBody openId="zingaro" now={NOON} />));
    expect(screen.getByText('Aperta tutti i giorni dalle 8:00 alle 16:00.')).toBeOnTheScreen();
    expect(screen.getByText(/Qui serve una giornata/)).toBeOnTheScreen();
    expect(screen.getByText('7 km · circa 2 ore (sola andata)')).toBeOnTheScreen();
    expect(screen.getByText('Le fonti che abbiamo letto non indicano mezzi pubblici: si va in auto.')).toBeOnTheScreen();
    expect(card('beach-zingaro').getByRole('button', { name: 'Sito ufficiale' })).toBeOnTheScreen();
  });

  it('i link ufficiali si aprono con Linking', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true as never);
    await render(wrap(<BeachesBody openId="cefalu" now={NOON} />));
    await userEvent.press(screen.getAllByRole('button', { name: 'Orari e avvisi' })[0]);
    expect(open).toHaveBeenCalledWith(expect.stringMatching(/^https:\/\/www\.trenitalia\.com/));
    open.mockRestore();
  });

  it('le fonti si aprono in elenco, una per sito', async () => {
    await render(wrap(<BeachesBody openId="zingaro" now={NOON} />));
    await userEvent.press(screen.getByRole('button', { name: 'Fonti' }));
    expect(screen.getAllByRole('button', { name: 'riservazingaro.it' })).toHaveLength(1);
  });

  it('funziona anche in polacco', async () => {
    await render(wrap(<BeachesBody now={NOON} />, 'pl'));
    expect(screen.getByText('8 plaż')).toBeOnTheScreen();
  });
});

describe('TripsBody', () => {
  it('mostra le gite, i filtri e le giornate già pensate', async () => {
    await render(wrap(<TripsBody now={NOON} />));
    expect(screen.getByText('8 gite')).toBeOnTheScreen();
    expect(screen.getByText('Giornate già pensate')).toBeOnTheScreen();
    expect(screen.getByText('Ville e mare')).toBeOnTheScreen();
  });

  it('«Mezza giornata» tiene Monreale, Bagheria e Segesta', async () => {
    await render(wrap(<TripsBody now={NOON} />));
    await choose('Mezza giornata');
    expect(screen.getByText('3 gite')).toBeOnTheScreen();
    expect(screen.queryByTestId('trip-cefalu')).toBeNull();
    await userEvent.press(screen.getByRole('button', { name: 'Togli il filtro Mezza giornata' }));
    expect(screen.getByText('8 gite')).toBeOnTheScreen();
  });

  it('la scheda di Erice dice 10 minuti di funivia e i periodi di chiusura, senza orari', async () => {
    await render(wrap(<TripsBody now={NOON} />));
    await userEvent.press(card('trip-erice').getByRole('button', { name: 'Cosa vedere e come arrivare' }));
    expect(screen.getByText('Funivia Trapani–Erice: 10 minuti di corsa')).toBeOnTheScreen();
    expect(screen.getByText('Orari stagionali, con periodi di chiusura: controlla le date.')).toBeOnTheScreen();
    expect(card('trip-erice').queryByText(/[0-9]{1,2}:[0-9]{2}/)).toBeNull();
  });

  it('Monreale avverte che la linea 389 va controllata', async () => {
    await render(wrap(<TripsBody now={NOON} />));
    await userEvent.press(card('trip-monreale').getByRole('button', { name: 'Cosa vedere e come arrivare' }));
    expect(screen.getByText(/Linee 389/)).toBeOnTheScreen();
    expect(screen.getByText(/sospeso e ripreso più volte/)).toBeOnTheScreen();
  });

  it('la spiaggia collegata si apre col suo id', async () => {
    await render(wrap(<TripsBody now={NOON} />));
    await userEvent.press(card('trip-bagheria').getByRole('button', { name: 'Cosa vedere e come arrivare' }));
    await userEvent.press(screen.getByRole('link', { name: 'Vedi la spiaggia' }));
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/guida/luogo/[id]', params: { id: 'capo-zafferano' } });
  });

  it('filtro per tema «Archeologia», stato vuoto e «Azzera»', async () => {
    await render(wrap(<TripsBody now={NOON} />));
    await choose('Archeologia');
    expect(screen.getByText('1 gita')).toBeOnTheScreen();
    await choose('Giornata intera');
    expect(screen.getByText('Nessuna gita con questi filtri.')).toBeOnTheScreen();
    await userEvent.press(screen.getByRole('button', { name: 'Azzera i filtri' }));
    expect(screen.getByText('8 gite')).toBeOnTheScreen();

    await choose('Archeologia');
    await resetFromPills('trips-active-filters');
    expect(screen.getByText('8 gite')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Filtri' })).toBeOnTheScreen();
  });
});
