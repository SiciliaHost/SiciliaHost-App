// jest.mock viene spostato sopra gli import: i finti si leggono solo quando vengono chiamati.
import * as api from '@/api';

const mockCallables: { app: string; name: string; data: unknown; args: number }[] = [];
let mockCallableResult: (name: string, data: unknown) => unknown = () => ({});
const mockInitializeAuth = jest.fn((app: { name: string }, _options?: unknown) => ({ appName: app.name }));
const mockSignInWithCustomToken = jest.fn(async (_auth: unknown, _token: string) => undefined);
const mockApps: { name: string }[] = [];

jest.mock('firebase/app', () => ({
  getApps: () => mockApps,
  initializeApp: (_config: unknown, name: string) => {
    const app = { name };
    mockApps.push(app);
    return app;
  },
}));
jest.mock('firebase/auth', () => ({
  initializeAuth: (app: { name: string }, options: unknown) => mockInitializeAuth(app, options),
  getAuth: (app: { name: string }) => ({ appName: app.name, reused: true }),
  getReactNativePersistence: (storage: unknown) => ({ type: 'LOCAL', storage }),
  signInWithCustomToken: (auth: unknown, token: string) => mockSignInWithCustomToken(auth, token),
}));
jest.mock('firebase/functions', () => ({
  getFunctions: (app: { name: string }) => ({ appName: app.name }),
  httpsCallable: (functions: { appName: string }, name: string) =>
    async (...args: unknown[]) => {
      mockCallables.push({ app: functions.appName, name, data: args[0], args: args.length });
      return { data: await mockCallableResult(name, args[0]) };
    },
}));


const BASE = 'https://us-central1-siciliahostmanager.cloudfunctions.net';
const fetchMock = jest.fn();
const reply = (status: number, body: unknown) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => {
    if (typeof body === 'string') throw new SyntaxError('non JSON');
    return body;
  },
});

beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
  mockCallables.length = 0;
  mockCallableResult = () => ({});
});

const lastUrl = () => fetchMock.mock.calls.at(-1)![0] as string;
const lastInit = () => fetchMock.mock.calls.at(-1)![1] as RequestInit;

describe('endpoint pubblici', () => {
  it('searchProperties mette in query solo i filtri presenti', async () => {
    fetchMock.mockResolvedValue(reply(200, [{ id: 'a' }]));
    await expect(api.searchProperties({ zone: 'Palermo — Kalsa', checkIn: '2027-01-02', checkOut: '2027-01-05', guests: 2 })).resolves.toEqual([{ id: 'a' }]);
    expect(lastUrl()).toBe(`${BASE}/searchProperties?zone=Palermo%20%E2%80%94%20Kalsa&checkIn=2027-01-02&checkOut=2027-01-05&guests=2`);
    await api.searchProperties({});
    expect(lastUrl()).toBe(`${BASE}/searchProperties`);
  });

  it('dettagli e disponibilità usano l’id nel percorso', async () => {
    fetchMock.mockResolvedValue(reply(200, { blocked: [{ start: '2027-01-01', end: '2027-01-03' }] }));
    await expect(api.getPropertyAvailability('a b')).resolves.toEqual([{ start: '2027-01-01', end: '2027-01-03' }]);
    expect(lastUrl()).toBe(`${BASE}/getPropertyAvailability/a%20b`);
    fetchMock.mockResolvedValue(reply(200, {}));
    await expect(api.getPropertyAvailability('x')).resolves.toEqual([]);
  });

  it('404 sul dettaglio è null, non un errore', async () => {
    fetchMock.mockResolvedValue(reply(404, {}));
    await expect(api.getPropertyDetail('x')).resolves.toBeNull();
    await expect(api.getEventDetail('x')).resolves.toBeNull();
  });

  it('listEvents filtra per genere', async () => {
    fetchMock.mockResolvedValue(reply(200, []));
    await api.listEvents('food-vino');
    expect(lastUrl()).toBe(`${BASE}/listEvents?genre=food-vino`);
  });

  it.each([
    [reply(500, {}), 'unavailable'],
    [reply(429, {}), 'rate-limited'],
    [reply(404, {}), 'not-found'],
    [reply(400, {}), 'invalid-argument'],
    [reply(200, 'html'), 'generic'],
  ])('traduce le risposte non riuscite (%#)', async (response, key) => {
    fetchMock.mockResolvedValue(response);
    await expect(api.searchProperties({})).rejects.toMatchObject({ name: 'ApiError', key });
  });

  it('senza rete lancia «network»', async () => {
    fetchMock.mockRejectedValue(new TypeError('Network request failed'));
    await expect(api.listEvents()).rejects.toMatchObject({ key: 'network' });
  });

  it('interrompe una richiesta che non risponde', async () => {
    jest.useFakeTimers();
    fetchMock.mockImplementation(
      (_url, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          init.signal!.addEventListener('abort', () => reject(Object.assign(new Error('Aborted'), { name: 'AbortError' })));
        })
    );
    const pending = expect(api.listEvents()).rejects.toMatchObject({ key: 'timeout' });
    await jest.advanceTimersByTimeAsync(20_001);
    await pending;
    jest.useRealTimers();
  });
});

describe('moduli pubblici (proposta evento, host, assistenza)', () => {
  const support = { name: 'Prova', email: 'prova@example.com', message: 'Messaggio di prova', language: 'it', website: '' };

  it('submitEventProposal va su /submitEvent', async () => {
    fetchMock.mockResolvedValue(reply(200, { ok: true, posterStored: false }));
    const proposal = { title: 't' } as never;
    await expect(api.submitEventProposal(proposal)).resolves.toEqual({ ok: true, posterStored: false });
    expect(lastUrl()).toBe(`${BASE}/submitEvent`);
    expect(lastInit()).toMatchObject({ method: 'POST', body: JSON.stringify({ title: 't' }) });
  });

  it.each([
    ['sendSupportMessage', () => api.sendSupportMessage(support)],
    ['sendHostMessage', () => api.sendHostMessage({ ...support, propertyId: 'p' })],
  ])('%s: ok, codice del server, rete assente', async (path, send) => {
    fetchMock.mockResolvedValue(reply(200, { ok: true }));
    await expect(send()).resolves.toEqual({ ok: true });
    expect(lastUrl()).toBe(`${BASE}/${path}`);
    fetchMock.mockResolvedValue(reply(429, { error: 'rate_limited' }));
    await expect(send()).resolves.toEqual({ ok: false, error: 'rate_limited' });
    fetchMock.mockResolvedValue(reply(500, 'html'));
    await expect(send()).resolves.toEqual({ ok: false, error: 'generic' });
    fetchMock.mockRejectedValue(new TypeError('Network request failed'));
    await expect(send()).resolves.toEqual({ ok: false, error: 'network' });
  });
});

describe('callable', () => {
  it.each([
    ['createDirectBooking', () => api.createDirectBooking({ propertyId: 'p' } as never), { propertyId: 'p' }],
    ['getDepositPayment', () => api.getDepositPayment('b', 't'), { bookingId: 'b', token: 't' }],
    ['getMyGuestHubData', () => api.getMyGuestHubData('b'), { bookingId: 'b' }],
    ['updateMyProfile', () => api.updateMyProfile('fr'), { language: 'fr' }],
    ['listConversations', () => api.listConversations('guest'), { role: 'guest' }],
    ['sendMessage', () => api.sendChatMessage('guest', 'c', 'ciao'), { role: 'guest', conversationId: 'c', text: 'ciao' }],
  ])('%s sull’app dell’account', async (name, run, data) => {
    mockCallableResult = () => ({ message: {}, conversations: [] });
    await run();
    expect(mockCallables).toEqual([{ app: '[DEFAULT]', name, data, args: 1 }]);
  });

  it.each([
    ['listMyBookings', () => api.listMyBookings()],
    ['getMyProfile', () => api.getMyProfile()],
    ['deleteMyAccount', () => api.deleteMyAccount()],
    ['getMessagingStatus', () => api.getMessagingStatus()],
  ])('%s non manda argomenti', async (name, run) => {
    mockCallableResult = () => ({ bookings: [] });
    await run();
    expect(mockCallables).toEqual([{ app: '[DEFAULT]', name, data: undefined, args: 0 }]);
  });

  it('estrae i campi dalle risposte', async () => {
    mockCallableResult = () => ({ bookings: [{ id: 'b' }], booking: { id: 'r' }, conversationId: 'c1' });
    await expect(api.listMyBookings()).resolves.toEqual([{ id: 'b' }]);
    await expect(api.redeemGuestHubCode('ABC')).resolves.toEqual({ id: 'r' });
    await expect(api.startConversation({ propertyId: 'p', text: 'ciao' })).resolves.toBe('c1');
  });

  it('non manda campi undefined (diventerebbero null sul server)', async () => {
    mockCallableResult = () => ({ conversationId: 'c' });
    await api.startConversation({ propertyId: 'p', text: 'ciao', checkIn: undefined, guests: undefined });
    expect(mockCallables[0].data).toStrictEqual({ propertyId: 'p', text: 'ciao' });
  });

  it('getConversation manda «after» solo nel polling', async () => {
    mockCallableResult = () => ({ conversation: {}, messages: [] });
    await api.getConversation('guest', 'c');
    await api.getConversation('guest', 'c', 0);
    expect(mockCallables.map((c) => c.data)).toStrictEqual([
      { role: 'guest', conversationId: 'c' },
      { role: 'guest', conversationId: 'c', after: 0 },
    ]);
  });

  it('gli errori delle callable arrivano come ApiError', async () => {
    mockCallableResult = () => {
      throw { code: 'functions/failed-precondition', message: 'Dates not available' };
    };
    await expect(api.createDirectBooking({} as never)).rejects.toMatchObject({ name: 'ApiError', key: 'dates-unavailable' });
  });
});

describe('Guest Hub anonimo', () => {
  it('usa l’app «guest-hub»: scambio, accesso col token, dati', async () => {
    mockCallableResult = (name) => (name === 'exchangeGuestHubCode' ? { customToken: 'tok' } : { booking: {} });
    await expect(api.loadGuestHub('codice')).resolves.toEqual({ booking: {} });
    expect(mockCallables.map((c) => [c.app, c.name])).toEqual([
      ['guest-hub', 'exchangeGuestHubCode'],
      ['guest-hub', 'getGuestHubData'],
    ]);
    expect(mockSignInWithCustomToken).toHaveBeenCalledWith(expect.objectContaining({ appName: 'guest-hub' }), 'tok');
  });

  it('un codice sconosciuto è «non trovato», la rete assente no', async () => {
    mockCallableResult = () => {
      throw { code: 'functions/not-found', message: 'Invalid or expired code' };
    };
    await expect(api.loadGuestHub('x')).rejects.toBeInstanceOf(api.GuestHubNotFoundError);
    mockCallableResult = () => {
      throw { code: 'functions/internal', message: 'internal' };
    };
    const error = await api.loadGuestHub('x').catch((e: unknown) => e);
    expect(error).not.toBeInstanceOf(api.GuestHubNotFoundError);
    expect(error).toMatchObject({ key: 'network' });
  });
});

describe('inizializzazione di Firebase', () => {
  it('inizializza Auth una sola volta per app, con persistenza su AsyncStorage', () => {
    api.accountAuth();
    api.accountAuth();
    api.guestHubAuth();
    api.functionsClient();
    api.functionsClient('guest-hub');
    expect(mockInitializeAuth.mock.calls.map(([app]) => app.name).sort()).toEqual(['[DEFAULT]', 'guest-hub']);
    for (const [, options] of mockInitializeAuth.mock.calls) {
      expect(options).toMatchObject({ persistence: { type: 'LOCAL', storage: expect.anything() } });
    }
  });
});
