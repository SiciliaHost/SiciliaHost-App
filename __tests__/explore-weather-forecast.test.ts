// Meteo di Palermo (MET Norway, Locationforecast 2.0 compact): lettura della risposta, mappa dei
// simboli, minime e massime per giorno in ora di Roma. Dati inventati ma della forma vera.
import { inRome, parseForecast, romeOffsetHours, skyFromSymbol } from '@/features/explore/weather/forecast';

interface Entry {
  time: string;
  temp: number;
  next1?: string;
  next6?: string;
  next12?: string;
}

function series(entries: Entry[]) {
  return {
    type: 'Feature',
    properties: {
      meta: { updated_at: '2026-12-01T10:05:00Z' },
      timeseries: entries.map((entry) => ({
        time: entry.time,
        data: {
          instant: { details: { air_temperature: entry.temp } },
          ...(entry.next1 ? { next_1_hours: { summary: { symbol_code: entry.next1 }, details: { precipitation_amount: 0 } } } : {}),
          ...(entry.next6 ? { next_6_hours: { summary: { symbol_code: entry.next6 }, details: { precipitation_amount: 0 } } } : {}),
          ...(entry.next12 ? { next_12_hours: { summary: { symbol_code: entry.next12 } } } : {}),
        },
      })),
    },
  };
}

// 1 dicembre 2026: a Roma è CET (UTC+1). Un'ora ogni ora fino a mezzanotte di Roma, poi ogni 6 ore.
const SAMPLE = series([
  { time: '2026-12-01T10:00:00Z', temp: 17.4, next1: 'partlycloudy_day', next6: 'cloudy', next12: 'rain' },
  { time: '2026-12-01T11:00:00Z', temp: 18.1, next1: 'partlycloudy_day', next6: 'cloudy' },
  { time: '2026-12-01T13:00:00Z', temp: 19.6, next1: 'cloudy', next6: 'lightrain' },
  { time: '2026-12-01T16:00:00Z', temp: 16.2, next1: 'cloudy', next6: 'clearsky_night' },
  { time: '2026-12-01T22:00:00Z', temp: 14.0, next1: 'clearsky_night', next6: 'clearsky_night' },
  // 2 dicembre a Roma: dalle 23:00 UTC (00:00 di Roma) fino alle 22:00 UTC (23:00 di Roma).
  { time: '2026-12-01T23:00:00Z', temp: 12.2, next6: 'clearsky_night' },
  { time: '2026-12-02T05:00:00Z', temp: 11.5, next6: 'fair_day' },
  { time: '2026-12-02T11:00:00Z', temp: 20.4, next6: 'heavyrainandthunder', next12: 'rain' },
  { time: '2026-12-02T17:00:00Z', temp: 16.0, next6: 'rain' },
  // 3 dicembre
  { time: '2026-12-02T23:00:00Z', temp: 13.0, next6: 'snow' },
  { time: '2026-12-03T11:00:00Z', temp: 21.0, next6: 'sleet' },
  // 4 dicembre
  { time: '2026-12-03T23:00:00Z', temp: 10.4, next6: 'fog' },
  { time: '2026-12-04T11:00:00Z', temp: 18.0, next6: 'clearsky_day' },
  // 5 dicembre
  { time: '2026-12-04T23:00:00Z', temp: 9.0, next6: 'cloudy' },
  { time: '2026-12-05T11:00:00Z', temp: 22.0, next6: 'cloudy' },
]);

const NOW = new Date('2026-12-01T10:20:00Z');

describe('skyFromSymbol', () => {
  it.each([
    ['clearsky_day', 'clear', false],
    ['clearsky_night', 'clear', true],
    ['clearsky_polartwilight', 'clear', false],
    ['fair_day', 'partly', false],
    ['partlycloudy_night', 'partly', true],
    ['cloudy', 'cloudy', false],
    ['fog', 'fog', false],
    ['lightrain', 'rain', false],
    ['heavyrainshowers_day', 'rain', false],
    ['lightrainshowersandthunder_night', 'thunder', true],
    ['heavyrainandthunder', 'thunder', false],
    ['lightsleet', 'sleet', false],
    ['heavysleetshowersandthunder_day', 'thunder', false],
    ['lightsnowshowers_night', 'snow', true],
  ])('%s -> %s (notte: %s)', (code, sky, night) => {
    expect(skyFromSymbol(code)).toEqual({ sky, night });
  });

  it('un simbolo sconosciuto o mancante non diventa un cielo inventato', () => {
    expect(skyFromSymbol('qualcosadinuovo')).toBeNull();
    expect(skyFromSymbol(undefined)).toBeNull();
  });
});

describe('parseForecast', () => {
  it('ora: la temperatura e il cielo dell\'ora più vicina nel passato, arrotondati', () => {
    const forecast = parseForecast(SAMPLE, NOW);
    expect(forecast?.current).toEqual({ temperature: 17, sky: 'partly', night: false });
  });

  it('i giorni sono in ora di Roma: oggi, poi i successivi, con minima e massima', () => {
    const forecast = parseForecast(SAMPLE, NOW, 3);
    expect(forecast?.today?.date).toBe('2026-12-01');
    expect(forecast?.next.map((day) => day.date)).toEqual(['2026-12-02', '2026-12-03', '2026-12-04']);
    // Oggi: dalle 11:00 alle 23:00 di Roma (ore 10:00-22:00 UTC); 23:00 UTC è già il 2 dicembre.
    expect(forecast?.today).toMatchObject({ min: 14, max: 20 });
    // 2 dicembre: da 23:00 UTC dell'1 a 22:59 UTC del 2.
    expect(forecast?.next[0]).toMatchObject({ min: 12, max: 20 });
    expect(forecast?.next[1]).toMatchObject({ min: 13, max: 21 });
  });

  it('il cielo del giorno è quello della parte centrale (verso le 14), con il simbolo diurno', () => {
    const forecast = parseForecast(SAMPLE, NOW, 3);
    // Oggi, 14:00 di Roma = 13:00 UTC: l'intervallo di 6 ore dice «lightrain».
    expect(forecast?.today?.sky).toBe('rain');
    // 2 dicembre: il 6h dell'ora 11:00 UTC (12:00 Roma) è il più vicino alle 14.
    expect(forecast?.next[0].sky).toBe('thunder');
    expect(forecast?.next[1].sky).toBe('sleet');
    expect(forecast?.next[2].sky).toBe('clear');
  });

  it('dalle 15 di Roma oggi non si mostra più: la massima è passata e un numero parziale mentirebbe', () => {
    // 14:00 UTC = 15:00 a Roma.
    const afternoon = parseForecast(SAMPLE, new Date('2026-12-01T14:00:00Z'), 3);
    expect(afternoon?.today).toBeNull();
    expect(afternoon?.next.map((day) => day.date)).toEqual(['2026-12-02', '2026-12-03', '2026-12-04']);
    // 13:59 UTC = 14:59 a Roma: ancora sì.
    expect(parseForecast(SAMPLE, new Date('2026-12-01T13:59:00Z'), 3)?.today).not.toBeNull();
  });

  it('di notte l\'icona di ora è quella notturna', () => {
    const night = parseForecast(SAMPLE, new Date('2026-12-01T22:10:00Z'));
    expect(night?.current).toEqual({ temperature: 14, sky: 'clear', night: true });
  });

  it('prima della prima ora usa la prima; con dati troppo vecchi non c\'è meteo', () => {
    expect(parseForecast(SAMPLE, new Date('2026-12-01T08:00:00Z'))?.current.temperature).toBe(17);
    expect(parseForecast(SAMPLE, new Date('2026-12-09T08:00:00Z'))).toBeNull();
  });

  it('usa anche minima e massima dell\'intervallo, quando ci sono', () => {
    const data = series([{ time: '2026-12-01T10:00:00Z', temp: 17, next1: 'cloudy', next6: 'cloudy' }]);
    (data.properties.timeseries[0].data as { next_6_hours: { details: Record<string, number> } }).next_6_hours.details = {
      air_temperature_min: 15.2,
      air_temperature_max: 22.6,
    };
    expect(parseForecast(data, NOW, 0)?.today).toMatchObject({ min: 15, max: 23 });
  });

  it('risposte malformate o vuote: nessun meteo, nessuna eccezione', () => {
    expect(parseForecast(null, NOW)).toBeNull();
    expect(parseForecast({}, NOW)).toBeNull();
    expect(parseForecast({ properties: { timeseries: [] } }, NOW)).toBeNull();
    expect(parseForecast({ properties: { timeseries: [{ time: 'ieri', data: {} }] } }, NOW)).toBeNull();
    expect(parseForecast({ properties: { timeseries: 'no' } }, NOW)).toBeNull();
  });

  it('aggiunge la data dell\'ultimo aggiornamento della sorgente', () => {
    expect(parseForecast(SAMPLE, NOW)?.updatedAt).toBe('2026-12-01T10:05:00Z');
  });
});

describe('ora di Roma senza Intl', () => {
  it('scarto: 1 ora d\'inverno, 2 d\'estate, con i passaggi alle 01:00 UTC dell\'ultima domenica', () => {
    expect(romeOffsetHours(new Date('2026-12-01T10:00:00Z'))).toBe(1);
    expect(romeOffsetHours(new Date('2026-07-01T10:00:00Z'))).toBe(2);
    expect(romeOffsetHours(new Date('2026-03-29T00:59:59Z'))).toBe(1);
    expect(romeOffsetHours(new Date('2026-03-29T01:00:00Z'))).toBe(2);
    expect(romeOffsetHours(new Date('2026-10-25T00:59:59Z'))).toBe(2);
    expect(romeOffsetHours(new Date('2026-10-25T01:00:00Z'))).toBe(1);
  });

  it('giorno e ora, anche a cavallo della mezzanotte e dell\'anno', () => {
    expect(inRome(new Date('2026-12-01T22:30:00Z'))).toEqual({ day: '2026-12-01', hour: 23 });
    expect(inRome(new Date('2026-12-01T23:00:00Z'))).toEqual({ day: '2026-12-02', hour: 0 });
    expect(inRome(new Date('2026-07-01T22:30:00Z'))).toEqual({ day: '2026-07-02', hour: 0 });
    expect(inRome(new Date('2026-12-31T23:30:00Z'))).toEqual({ day: '2027-01-01', hour: 0 });
  });

  it('coincide con Intl dove Intl c\'è (Node), per tutto un anno', () => {
    const intl = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' });
    const hours = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', hour: '2-digit', hourCycle: 'h23' });
    for (let h = 0; h < 366 * 24; h += 7) {
      const date = new Date(Date.UTC(2026, 0, 1) + h * 3_600_000);
      expect(inRome(date)).toEqual({ day: intl.format(date), hour: Number(hours.format(date)) });
    }
  });
});
