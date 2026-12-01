// La fascia del meteo nella home: dati, attribuzione, lingue e i casi in cui sparisce.
import { render, screen, waitFor } from '@testing-library/react-native';
import type { ReactElement } from 'react';

import { skyDrawing, WeatherStrip } from '@/features/explore/components/WeatherStrip';
import type { Forecast } from '@/features/explore/weather/forecast';
import { I18nProvider } from '@/i18n';

const mockGet = jest.fn<Promise<Forecast | null>, []>();
jest.mock('@/features/explore/weather/source', () => ({ weather: { get: () => mockGet() } }));

const FORECAST: Forecast = {
  current: { temperature: 21, sky: 'partly', night: false },
  today: { date: '2026-12-01', min: 14, max: 22, sky: 'rain' },
  next: [
    { date: '2026-12-02', min: 13, max: 20, sky: 'thunder' },
    { date: '2026-12-03', min: 12, max: 19, sky: null },
    { date: '2026-12-04', min: 11, max: 18, sky: 'clear' },
  ],
  updatedAt: null,
};

const renderIn = (tag: string, ui: ReactElement = <WeatherStrip />) => render(<I18nProvider deviceTags={[tag]}>{ui}</I18nProvider>);

beforeEach(() => mockGet.mockReset());

describe('WeatherStrip', () => {
  it('mostra ora, minima e massima di oggi, i tre giorni dopo e l\'attribuzione', async () => {
    mockGet.mockResolvedValue(FORECAST);
    await renderIn('it');
    expect(await screen.findByTestId('weather')).toBeOnTheScreen();
    expect(screen.getByText('21°')).toBeOnTheScreen();
    expect(screen.getByText('Palermo · Poco nuvoloso')).toBeOnTheScreen();
    expect(screen.getByText('Min 14° · Max 22°')).toBeOnTheScreen();
    // I tre giorni dopo: massima e minima, nell'ordine.
    expect(screen.getByText('20°')).toBeOnTheScreen();
    expect(screen.getByText('19°')).toBeOnTheScreen();
    expect(screen.getByText('18°')).toBeOnTheScreen();
    expect(screen.getByText('Dati: MET Norway')).toBeOnTheScreen();
  });

  it('un solo elemento accessibile che dice tutto, con l\'attribuzione', async () => {
    mockGet.mockResolvedValue(FORECAST);
    await renderIn('it');
    const strip = await screen.findByTestId('weather');
    const label = String(strip.props.accessibilityLabel);
    expect(label).toContain('Meteo a Palermo');
    expect(label).toContain('adesso 21 gradi, Poco nuvoloso');
    expect(label).toContain('Oggi minima 14, massima 22');
    // Il giorno è per esteso e nella lingua dell'app; senza simbolo riconosciuto non si nomina un cielo.
    expect(label).toContain('mercoledì: Temporale, minima 13, massima 20');
    expect(label).toContain('giovedì: minima 12, massima 19');
    expect(label).toContain('Dati: MET Norway');
  });

  it.each([
    ['en', 'Palermo · Partly cloudy', 'Low 14° · High 22°', 'Data: MET Norway'],
    ['fr', 'Palerme · Peu nuageux', 'Min 14° · Max 22°', 'Données : MET Norway'],
    ['pl', 'Palermo · Częściowe zachmurzenie', 'Min 14° · Maks. 22°', 'Dane: MET Norway'],
  ])('nella lingua %s', async (tag, place, range, attribution) => {
    mockGet.mockResolvedValue(FORECAST);
    await renderIn(tag);
    expect(await screen.findByText(place)).toBeOnTheScreen();
    expect(screen.getByText(range)).toBeOnTheScreen();
    expect(screen.getByText(attribution)).toBeOnTheScreen();
  });

  it('di sera, senza minima e massima di oggi, non le inventa e mostra i giorni dopo', async () => {
    mockGet.mockResolvedValue({ ...FORECAST, today: null });
    await renderIn('it');
    expect(await screen.findByText('21°')).toBeOnTheScreen();
    expect(screen.queryByText(/Min 14/)).toBeNull();
    expect(screen.getByText('20°')).toBeOnTheScreen();
    const label = String(screen.getByTestId('weather').props.accessibilityLabel);
    expect(label).toContain('adesso 21 gradi, Poco nuvoloso. mercoledì');
    expect(label).not.toContain('Oggi minima');
  });

  it('mentre carica c\'è uno scheletro, non un errore', async () => {
    mockGet.mockReturnValue(new Promise(() => undefined));
    await renderIn('it');
    expect(screen.getByTestId('weather-loading')).toBeOnTheScreen();
    expect(screen.queryByTestId('weather')).toBeNull();
  });

  it('se il meteo non c\'è la fascia sparisce, senza testo d\'errore', async () => {
    mockGet.mockResolvedValue(null);
    await renderIn('it');
    await waitFor(() => expect(screen.queryByTestId('weather-loading')).toBeNull());
    expect(screen.queryByTestId('weather')).toBeNull();
    expect(screen.queryByText(/errore|Riprova/i)).toBeNull();
  });

  it('se la richiesta lancia comunque la fascia sparisce', async () => {
    mockGet.mockRejectedValue(new Error('boom'));
    await renderIn('it');
    await waitFor(() => expect(screen.queryByTestId('weather-loading')).toBeNull());
    expect(screen.queryByTestId('weather')).toBeNull();
  });

  it('senza simbolo riconosciuto non disegna un\'icona inventata ma mostra la temperatura', async () => {
    mockGet.mockResolvedValue({ ...FORECAST, current: { temperature: 9, sky: null, night: false } });
    await renderIn('it');
    expect(await screen.findByText('9°')).toBeOnTheScreen();
    expect(screen.getByText('Meteo a Palermo')).toBeOnTheScreen();
  });
});

describe('skyDrawing', () => {
  it('di notte serenità e nuvole sparse cambiano disegno, il resto no', () => {
    expect(skyDrawing('clear')).toBe('sky-clear');
    expect(skyDrawing('clear', true)).toBe('moon');
    expect(skyDrawing('partly', true)).toBe('sky-partly-night');
    expect(skyDrawing('rain', true)).toBe('sky-rain');
  });
});
