// Meteo di Palermo: dalla risposta di MET Norway (Locationforecast 2.0, formato «compact») a ciò
// che la home mostra. Modulo puro, senza rete né React. Giorni e ore sono quelli di Roma, non
// quelli del telefono: a Palermo il giorno cambia a mezzanotte di Roma.

export type SkyKind = 'clear' | 'partly' | 'cloudy' | 'fog' | 'rain' | 'sleet' | 'snow' | 'thunder';

export interface Sky {
  sky: SkyKind;
  /** Solo per il cielo «adesso»: serenità e nuvole sparse hanno il disegno della notte. */
  night: boolean;
}

export interface WeatherDay {
  /** AAAA-MM-GG in ora di Roma. */
  date: string;
  min: number;
  max: number;
  /** Il cielo del giorno (verso le 14); `null` se il simbolo non si riconosce. */
  sky: SkyKind | null;
}

export interface Forecast {
  current: { temperature: number; sky: SkyKind | null; night: boolean };
  /**
   * Minima e massima di oggi, calcolate sulle ore che restano (la previsione parte da adesso).
   * `null` dalle 15 di Roma in poi: a quel punto la massima del giorno è già passata e un numero
   * parziale sembrerebbe quello vero. Meglio non mostrarlo.
   */
  today: WeatherDay | null;
  /** I giorni dopo oggi (fino a `daysAhead`), ciascuno con tutte le sue ore. */
  next: WeatherDay[];
  /** `meta.updated_at` della sorgente, se c'è. */
  updatedAt: string | null;
}

/** Il punto di Palermo che usa il sito per il meteo. */
export const PALERMO = { lat: 38.1157, lon: 13.3615 } as const;

const HOUR_MS = 60 * 60 * 1000;
/** Oltre queste ore dall'ultima ora della previsione il «adesso» non è più credibile. */
const STALE_AFTER_MS = 3 * HOUR_MS;
const REPRESENTATIVE_HOUR = 14;
const DAYTIME = { from: 8, to: 20 } as const;
/** Dalle 15 di Roma la massima di oggi è passata: «oggi» non si mostra più. */
const TODAY_RANGE_UNTIL_HOUR = 15;

/**
 * Dal `symbol_code` di MET (es. `lightrainshowersandthunder_night`) al tipo di cielo. Si guarda la
 * parola dentro il codice, non una tabella dei ~50 simboli: i nuovi codici cadono nel gruppo giusto.
 * Sconosciuto → `null`: meglio nessuna icona che un'icona sbagliata.
 */
export function skyFromSymbol(code: string | undefined | null): Sky | null {
  if (typeof code !== 'string' || code === '') return null;
  const base = code.replace(/_(day|night|polartwilight)$/, '');
  const night = code.endsWith('_night');
  const sky = ((): SkyKind | null => {
    if (base.includes('thunder')) return 'thunder';
    if (base.includes('sleet')) return 'sleet';
    if (base.includes('snow')) return 'snow';
    if (base.includes('rain')) return 'rain';
    if (base === 'fog') return 'fog';
    if (base === 'clearsky') return 'clear';
    if (base === 'fair' || base === 'partlycloudy') return 'partly';
    if (base === 'cloudy') return 'cloudy';
    return null;
  })();
  return sky ? { sky, night } : null;
}

// L'ora di Roma si calcola con le regole dell'ora legale europea (ultima domenica di marzo e di
// ottobre, alle 01:00 UTC), senza Intl: sul telefono (Hermes) `formatToParts` e `hourCycle` non
// sono verificati, e un'eccezione qui toglierebbe il meteo senza che i test lo vedano.
function lastSundayUtc(year: number, month: number): number {
  const lastDay = new Date(Date.UTC(year, month + 1, 0, 1));
  return lastDay.getTime() - lastDay.getUTCDay() * 24 * HOUR_MS;
}

/** Scarto di Roma da UTC, in ore: 2 con l'ora legale, 1 senza. */
export function romeOffsetHours(date: Date): number {
  const year = date.getUTCFullYear();
  const summer = date.getTime() >= lastSundayUtc(year, 2) && date.getTime() < lastSundayUtc(year, 9);
  return summer ? 2 : 1;
}

/** Giorno (AAAA-MM-GG) e ora (0-23) di Roma di un istante. */
export function inRome(date: Date): { day: string; hour: number } {
  const local = new Date(date.getTime() + romeOffsetHours(date) * HOUR_MS);
  const pad = (n: number) => String(n).padStart(2, '0');
  return { day: `${local.getUTCFullYear()}-${pad(local.getUTCMonth() + 1)}-${pad(local.getUTCDate())}`, hour: local.getUTCHours() };
}

interface Entry {
  at: Date;
  temperature: number;
  min: number | null;
  max: number | null;
  next1: string | undefined;
  next6: string | undefined;
  next12: string | undefined;
}

type Json = Record<string, unknown>;
const isObject = (value: unknown): value is Json => typeof value === 'object' && value !== null && !Array.isArray(value);
const num = (value: unknown): number | null => (typeof value === 'number' && Number.isFinite(value) ? value : null);
const symbolOf = (period: unknown): string | undefined => {
  if (!isObject(period) || !isObject(period.summary)) return undefined;
  return typeof period.summary.symbol_code === 'string' ? period.summary.symbol_code : undefined;
};

function readEntry(raw: unknown): Entry | null {
  if (!isObject(raw) || typeof raw.time !== 'string' || !isObject(raw.data)) return null;
  const at = new Date(raw.time);
  if (Number.isNaN(at.getTime())) return null;
  const instant = isObject(raw.data.instant) && isObject(raw.data.instant.details) ? raw.data.instant.details : null;
  const temperature = instant ? num(instant.air_temperature) : null;
  if (temperature === null) return null;
  const next6 = raw.data.next_6_hours;
  const details6 = isObject(next6) && isObject(next6.details) ? next6.details : {};
  return {
    at,
    temperature,
    min: num(details6.air_temperature_min),
    max: num(details6.air_temperature_max),
    next1: symbolOf(raw.data.next_1_hours),
    next6: symbolOf(next6),
    next12: symbolOf(raw.data.next_12_hours),
  };
}

function daySky(entries: { entry: Entry; hour: number }[]): SkyKind | null {
  const daytime = entries.filter(({ hour }) => hour >= DAYTIME.from && hour < DAYTIME.to);
  const pool = daytime.length > 0 ? daytime : entries;
  const best = [...pool].sort((a, b) => Math.abs(a.hour - REPRESENTATIVE_HOUR) - Math.abs(b.hour - REPRESENTATIVE_HOUR))[0];
  if (!best) return null;
  // Il simbolo di un giorno non porta mai la notte: ci interessa il tipo di cielo.
  return skyFromSymbol(best.entry.next6 ?? best.entry.next12 ?? best.entry.next1)?.sky ?? null;
}

/**
 * @param data  il JSON di MET, così com'è (anche se malformato: allora `null`)
 * @param now   l'istante «adesso» (si passa nei test)
 * @param daysAhead quanti giorni dopo oggi (default 3)
 */
export function parseForecast(data: unknown, now: Date = new Date(), daysAhead = 3): Forecast | null {
  if (!isObject(data) || !isObject(data.properties) || !Array.isArray(data.properties.timeseries)) return null;
  const entries = data.properties.timeseries
    .map(readEntry)
    .filter((entry): entry is Entry => entry !== null)
    .sort((a, b) => a.at.getTime() - b.at.getTime());
  if (entries.length === 0) return null;

  const past = entries.filter((entry) => entry.at.getTime() <= now.getTime());
  const nowEntry = past.length > 0 ? past[past.length - 1] : entries[0];
  if (now.getTime() - nowEntry.at.getTime() > STALE_AFTER_MS) return null;

  const { day: todayDate, hour: nowHour } = inRome(now);
  const byDay = new Map<string, { entry: Entry; hour: number }[]>();
  for (const entry of entries) {
    if (entry.at.getTime() + HOUR_MS <= now.getTime()) continue; // l'ora è già passata
    const { day, hour } = inRome(entry.at);
    const list = byDay.get(day) ?? [];
    list.push({ entry, hour });
    byDay.set(day, list);
  }

  const summarise = (date: string): WeatherDay => {
    const list = byDay.get(date) ?? [];
    const temperatures = list.flatMap(({ entry }) => [entry.temperature, entry.min ?? entry.temperature, entry.max ?? entry.temperature]);
    return { date, min: Math.round(Math.min(...temperatures)), max: Math.round(Math.max(...temperatures)), sky: daySky(list) };
  };

  const today = byDay.has(todayDate) && nowHour < TODAY_RANGE_UNTIL_HOUR ? summarise(todayDate) : null;
  const next = [...byDay.keys()]
    .filter((day) => day > todayDate)
    .sort()
    .slice(0, daysAhead)
    .map(summarise);

  const sky = skyFromSymbol(nowEntry.next1 ?? nowEntry.next6);
  const updatedAt = isObject(data.properties.meta) && typeof data.properties.meta.updated_at === 'string' ? data.properties.meta.updated_at : null;
  return {
    current: { temperature: Math.round(nowEntry.temperature), sky: sky?.sky ?? null, night: sky?.night ?? false },
    today,
    next,
    updatedAt,
  };
}
