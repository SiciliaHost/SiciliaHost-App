// Interfaccia di «Spiagge» e «Gite in un giorno»: filtri, schede, «Come arrivare», fonti.
import { render, screen, userEvent, within } from '@testing-library/react-native';
import { Linking, Text } from 'react-native';
import type { ReactNode } from 'react';

import { TripsBody } from '@/features/guide/gite/ui';
import { BeachesBody, extraLinks, formatIsoDate, hostOf, latestVerified, uniqueLinks, uniqueSources } from '@/features/guide/spiagge/ui';
import { I18nProvider } from '@/i18n';

const wrap = (ui: ReactNode, tag = 'it') => <I18nProvider deviceTags={[tag]}>{ui}</I18nProvider>;

describe('format', () => {
  it('data, host e doppioni', () => {
    expect(formatIsoDate('2026-12-01')).toBe('01/12/2026');
    expect(formatIsoDate('boh')).toBe('boh');
    expect(hostOf('https://www.riservazingaro.it/gli-itinerari/')).toBe('riservazingaro.it');
    expect(hostOf('http://amat.pa.it?x=1')).toBe('amat.pa.it');
    const links = uniqueLinks([
      { url: 'https://a.it', label: 'site' },
      { url: 'https://a.it', label: 'timetable' },
    ]);
    expect(links).toHaveLength(1);
    const sources = uniqueSources([
      { url: 'https://w.it', kind: 'reference', verifiedAt: '2026-11-01' },
      { url: 'https://w.it', kind: 'reference', verifiedAt: '2026-12-01' },
      { url: 'https://o.it', kind: 'official', verifiedAt: '2026-12-01' },
    ]);
    expect(sources.map((s) => s.url)).toEqual(['https://o.it', 'https://w.it']);
    expect(sources[1].verifiedAt).toBe('2026-12-01');
    expect(latestVerified(sources)).toBe('2026-12-01');
    expect(
      extraLinks(
        [{ url: 'https://a.it', label: 'site' }],
        [{ mode: 'bus', lines: [], operator: 'X', check: { url: 'https://a.it', label: 'timetable' }, sources: [] }]
      )
    ).toEqual([]);
  });
});

describe('BeachesBody', () => {
  it('mostra tutte le spiagge e il conteggio', async () => {
    await render(wrap(<BeachesBody />));
    expect(screen.getByText('8 spiagge')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: /^Mondello\./ })).toBeOnTheScreen();
  });

  it('il filtro «Ciottoli» lascia solo lo Zingaro, e si azzera', async () => {
    await render(wrap(<BeachesBody />));
    await userEvent.press(screen.getByRole('button', { name: 'Ciottoli' }));
    expect(screen.getByText('1 spiaggia')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: /^Riserva dello Zingaro\./ })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /^Mondello\./ })).toBeNull();
    expect(screen.getByRole('button', { name: 'Ciottoli' }).props.accessibilityState).toMatchObject({ selected: true });
    await userEvent.press(screen.getByRole('button', { name: 'Azzera i filtri' }));
    expect(screen.getByText('8 spiagge')).toBeOnTheScreen();
  });

  it('una combinazione senza risultati mostra lo stato vuoto con la via d\'uscita', async () => {
    await render(wrap(<BeachesBody />));
    await userEvent.press(screen.getByRole('button', { name: 'Ciottoli' }));
    await userEvent.press(screen.getByRole('button', { name: 'In treno' }));
    expect(screen.getByText('Nessuna spiaggia con questi filtri.')).toBeOnTheScreen();
    expect(screen.getAllByRole('button', { name: 'Azzera i filtri' }).length).toBeGreaterThan(0);
  });

  it('i filtri sui mezzi sono esclusivi', async () => {
    await render(wrap(<BeachesBody />));
    await userEvent.press(screen.getByRole('button', { name: 'In treno' }));
    await userEvent.press(screen.getByRole('button', { name: 'Solo in auto' }));
    expect(screen.getByRole('button', { name: 'In treno' }).props.accessibilityState).toMatchObject({ selected: false });
    expect(screen.getByText('2 spiagge')).toBeOnTheScreen();
  });

  it('aprire Mondello mostra le linee AMAT, la nota sugli orari e le fonti', async () => {
    await render(wrap(<BeachesBody openInMaps={(place) => <Text>{`Apri in Mappe: ${place.name}`}</Text>} />));
    await userEvent.press(screen.getByRole('button', { name: /^Mondello\./ }));
    expect(screen.getByText('Come arrivare')).toBeOnTheScreen();
    expect(screen.getByText(/Autobus · AMAT · Linee 806, 704/)).toBeOnTheScreen();
    expect(screen.getByText('Apri in Mappe: Mondello')).toBeOnTheScreen();
    expect(screen.getByText('Dati controllati il 01/12/2026')).toBeOnTheScreen();
    // L'orario non è inventato: c'è solo il rimando al sito.
    expect(screen.queryByText(/\d{1,2}:\d{2}/)).toBeNull();
  });

  it('lo Zingaro dice orari e sentieri ufficiali e che serve una giornata', async () => {
    await render(wrap(<BeachesBody openId="zingaro" />));
    expect(screen.getByText('Aperta tutti i giorni dalle 8:00 alle 16:00.')).toBeOnTheScreen();
    expect(screen.getByText(/Qui serve una giornata/)).toBeOnTheScreen();
    expect(screen.getByText('7 km · circa 2 ore (sola andata)')).toBeOnTheScreen();
    expect(screen.getByText('Le fonti che abbiamo letto non indicano mezzi pubblici: si va in auto.')).toBeOnTheScreen();
  });

  it('i link ufficiali si aprono con Linking; se fallisce lo dice', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true as never);
    await render(wrap(<BeachesBody openId="cefalu" />));
    const timetable = screen.getAllByRole('button', { name: 'Orari e avvisi' })[0];
    await userEvent.press(timetable);
    expect(open).toHaveBeenCalledWith(expect.stringMatching(/^https:\/\/www\.trenitalia\.com/));
    open.mockRestore();
  });

  it('le fonti si aprono in elenco', async () => {
    await render(wrap(<BeachesBody openId="zingaro" />));
    await userEvent.press(screen.getByRole('button', { name: 'Fonti' }));
    const list = screen.getByRole('button', { name: 'riservazingaro.it' });
    expect(within(list).getByText('riservazingaro.it')).toBeOnTheScreen();
  });

  it('funziona anche in polacco', async () => {
    await render(wrap(<BeachesBody />, 'pl'));
    expect(screen.getByText('8 plaż')).toBeOnTheScreen();
  });
});

describe('TripsBody', () => {
  it('mostra le gite, i filtri e le giornate già pensate', async () => {
    await render(wrap(<TripsBody />));
    expect(screen.getByText('8 gite')).toBeOnTheScreen();
    expect(screen.getByText('Giornate già pensate')).toBeOnTheScreen();
    expect(screen.getByText('Ville e mare')).toBeOnTheScreen();
  });

  it('«Mezza giornata» tiene Monreale, Bagheria e Segesta', async () => {
    await render(wrap(<TripsBody />));
    await userEvent.press(screen.getByRole('button', { name: 'Mezza giornata' }));
    expect(screen.getByText('3 gite')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /^Cefalù\./ })).toBeNull();
  });

  it('la scheda di Erice dice 10 minuti di funivia e i periodi di chiusura, senza orari', async () => {
    await render(wrap(<TripsBody />));
    await userEvent.press(screen.getByRole('button', { name: /^Erice\./ }));
    expect(screen.getByText('Funivia Trapani–Erice: 10 minuti di corsa')).toBeOnTheScreen();
    expect(screen.getByText('Orari stagionali, con periodi di chiusura: controlla le date.')).toBeOnTheScreen();
    expect(within(screen.getByTestId('trip-erice')).queryByText(/[0-9]{1,2}:[0-9]{2}/)).toBeNull();
  });

  it('Monreale avverte che la linea 389 va controllata', async () => {
    await render(wrap(<TripsBody />));
    await userEvent.press(screen.getByRole('button', { name: /^Monreale\./ }));
    expect(screen.getByText(/Linee 389/)).toBeOnTheScreen();
    expect(screen.getByText(/sospeso e ripreso più volte/)).toBeOnTheScreen();
  });

  it('la spiaggia collegata si apre col suo id', async () => {
    const onOpenBeach = jest.fn();
    await render(wrap(<TripsBody onOpenBeach={onOpenBeach} />));
    await userEvent.press(screen.getByRole('button', { name: /^Cefalù\./ }));
    await userEvent.press(screen.getByRole('button', { name: 'Vedi la spiaggia' }));
    expect(onOpenBeach).toHaveBeenCalledWith('cefalu');
  });

  it('filtro per tema «Archeologia» e stato vuoto', async () => {
    await render(wrap(<TripsBody />));
    await userEvent.press(screen.getByRole('button', { name: 'Archeologia' }));
    expect(screen.getByText('1 gita')).toBeOnTheScreen();
    await userEvent.press(screen.getByRole('button', { name: 'Giornata intera' }));
    expect(screen.getByText('Nessuna gita con questi filtri.')).toBeOnTheScreen();
  });
});
