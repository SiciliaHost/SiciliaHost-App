// Il client del meteo: un'unica richiesta in volo, cache di almeno 30 minuti (e fino a `Expires`),
// richiesta condizionale, User-Agent identificativo e mai un'eccezione verso la home.
import { createWeatherClient, MET_URL } from '@/features/explore/weather/client';

const BODY = {
  properties: {
    meta: { updated_at: '2026-12-01T10:00:00Z' },
    timeseries: [
      {
        time: '2026-12-01T10:00:00Z',
        data: { instant: { details: { air_temperature: 18.2 } }, next_1_hours: { summary: { symbol_code: 'clearsky_day' } } },
      },
      { time: '2026-12-02T10:00:00Z', data: { instant: { details: { air_temperature: 20 } }, next_6_hours: { summary: { symbol_code: 'cloudy' } } } },
    ],
  },
};

const MIN = 60 * 1000;
const T0 = new Date('2026-12-01T10:10:00Z').getTime();

function response(status: number, headers: Record<string, string> = {}, body: unknown = BODY) {
  return { status, ok: status >= 200 && status < 300, headers: { get: (name: string) => headers[name.toLowerCase()] ?? null }, json: async () => body };
}

function setup(replies: (() => ReturnType<typeof response> | Promise<never>)[]) {
  let now = T0;
  const fetchMock = jest.fn<Promise<ReturnType<typeof response>>, [string, { headers: Record<string, string> }]>(async () => {
    const reply = replies.shift();
    if (!reply) throw new Error('richiesta non prevista');
    return reply();
  });
  const client = createWeatherClient({ fetch: fetchMock, now: () => new Date(now), userAgent: 'SiciliaHost-App/1.0.0 (+https://siciliahost.com)' });
  return { client, fetchMock, advance: (ms: number) => (now += ms) };
}

describe('createWeatherClient', () => {
  it('chiede il punto di Palermo con uno User-Agent che identifica l\'app', async () => {
    const { client, fetchMock } = setup([() => response(200)]);
    const forecast = await client.get();
    expect(forecast?.current.temperature).toBe(18);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(MET_URL);
    expect(url).toBe('https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=38.1157&lon=13.3615');
    expect(init.headers['User-Agent']).toBe('SiciliaHost-App/1.0.0 (+https://siciliahost.com)');
  });

  it('non richiama prima di 30 minuti, nemmeno se Expires è prima', async () => {
    const { client, fetchMock, advance } = setup([() => response(200, { expires: new Date(T0 + 5 * MIN).toUTCString() })]);
    await client.get();
    advance(29 * MIN);
    await client.get();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('rispetta Expires se è dopo i 30 minuti', async () => {
    const { client, fetchMock, advance } = setup([
      () => response(200, { expires: new Date(T0 + 50 * MIN).toUTCString() }),
      () => response(200),
    ]);
    await client.get();
    advance(40 * MIN);
    await client.get();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    advance(11 * MIN);
    await client.get();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('dopo la scadenza chiede in modo condizionale e con 304 tiene i dati', async () => {
    const { client, fetchMock, advance } = setup([
      () => response(200, { 'last-modified': 'Tue, 01 Dec 2026 10:00:00 GMT' }),
      () => response(304),
    ]);
    await client.get();
    advance(31 * MIN);
    const forecast = await client.get();
    expect(fetchMock.mock.calls[1][1].headers['If-Modified-Since']).toBe('Tue, 01 Dec 2026 10:00:00 GMT');
    expect(forecast?.current.temperature).toBe(18);
  });

  it('più richieste insieme fanno una sola chiamata', async () => {
    const { client, fetchMock } = setup([() => response(200)]);
    const [a, b] = await Promise.all([client.get(), client.get()]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(a).toEqual(b);
  });

  it('se la rete cade non lancia: nessun meteo, e non martella il servizio', async () => {
    const { client, fetchMock, advance } = setup([() => Promise.reject(new TypeError('Network request failed')), () => response(200)]);
    await expect(client.get()).resolves.toBeNull();
    advance(2 * MIN);
    await expect(client.get()).resolves.toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    advance(4 * MIN);
    await expect(client.get()).resolves.not.toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('con 403 o 429 aspetta mezz\'ora prima di riprovare', async () => {
    const { client, fetchMock, advance } = setup([() => response(429), () => response(200)]);
    await expect(client.get()).resolves.toBeNull();
    advance(20 * MIN);
    await client.get();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    advance(11 * MIN);
    await expect(client.get()).resolves.not.toBeNull();
  });

  it('un errore dopo un successo tiene l\'ultimo meteo buono', async () => {
    const { client, advance } = setup([() => response(200), () => response(500)]);
    await client.get();
    advance(31 * MIN);
    const forecast = await client.get();
    expect(forecast?.current.temperature).toBe(18);
  });

  it('una risposta che non è un meteo valido non rompe nulla', async () => {
    const { client } = setup([() => response(200, {}, { hello: 'world' })]);
    await expect(client.get()).resolves.toBeNull();
  });
});
