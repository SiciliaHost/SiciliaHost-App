// Il client di MET Norway: gratuito anche per uso commerciale a due condizioni, che qui si
// rispettano (https://api.met.no/doc/TermsOfService): uno User-Agent che identifica l'app e
// pochissime chiamate. Una sola richiesta in volo; i dati restano in memoria almeno 30 minuti e
// comunque fino a `Expires`; poi si chiede con `If-Modified-Since` e un 304 non scarica nulla.
// Mai eccezioni verso la home: se qualcosa va storto il meteo semplicemente non c'è.
import { parseForecast, PALERMO, type Forecast } from './forecast';

export const MET_URL = `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${PALERMO.lat}&lon=${PALERMO.lon}`;

const MINUTE = 60 * 1000;
const MIN_CACHE_MS = 30 * MINUTE;
const RETRY_AFTER_ERROR_MS = 5 * MINUTE;
const RETRY_AFTER_REFUSAL_MS = 30 * MINUTE;
/** Oltre queste ore i dati vecchi non si mostrano più nemmeno se la rete non risponde. */
const MAX_AGE_MS = 6 * 60 * MINUTE;

interface Reply {
  status: number;
  ok: boolean;
  headers: { get(name: string): string | null };
  json(): Promise<unknown>;
}

export interface WeatherClientDeps {
  fetch: (url: string, init: { headers: Record<string, string> }) => Promise<Reply>;
  now?: () => Date;
  userAgent: string;
}

export interface WeatherClient {
  /** Il meteo adesso; `null` se non c'è (rete, rifiuto, dati vecchi o non validi). Non lancia mai. */
  get(): Promise<Forecast | null>;
}

export function createWeatherClient({ fetch, now = () => new Date(), userAgent }: WeatherClientDeps): WeatherClient {
  let raw: unknown = null;
  let fetchedAt = 0;
  let nextCheckAt = 0;
  let lastModified: string | null = null;
  let inFlight: Promise<void> | null = null;

  const usable = (): Forecast | null => {
    if (raw === null || now().getTime() - fetchedAt > MAX_AGE_MS) return null;
    return parseForecast(raw, now());
  };

  async function refresh(): Promise<void> {
    const startedAt = now().getTime();
    try {
      const headers: Record<string, string> = { 'User-Agent': userAgent, Accept: 'application/json' };
      if (raw !== null && lastModified) headers['If-Modified-Since'] = lastModified;
      const reply = await fetch(MET_URL, { headers });
      const expires = Date.parse(reply.headers.get('expires') ?? '');
      const nextAfterSuccess = Math.max(startedAt + MIN_CACHE_MS, Number.isNaN(expires) ? 0 : expires);
      if (reply.status === 304 && raw !== null) {
        fetchedAt = startedAt;
        nextCheckAt = nextAfterSuccess;
        return;
      }
      if (reply.status === 403 || reply.status === 429) {
        nextCheckAt = startedAt + RETRY_AFTER_REFUSAL_MS;
        return;
      }
      if (!reply.ok) {
        nextCheckAt = startedAt + RETRY_AFTER_ERROR_MS;
        return;
      }
      const body = await reply.json();
      if (parseForecast(body, now()) === null) {
        nextCheckAt = startedAt + RETRY_AFTER_ERROR_MS;
        return;
      }
      raw = body;
      fetchedAt = startedAt;
      lastModified = reply.headers.get('last-modified');
      nextCheckAt = nextAfterSuccess;
    } catch {
      nextCheckAt = startedAt + RETRY_AFTER_ERROR_MS;
    }
  }

  return {
    async get() {
      if (now().getTime() >= nextCheckAt) {
        inFlight ??= refresh().finally(() => {
          inFlight = null;
        });
        await inFlight;
      }
      return usable();
    },
  };
}
