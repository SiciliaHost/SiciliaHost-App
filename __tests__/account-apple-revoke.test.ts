import { revokeAppleAuthorizationCode } from '@/features/account/appleRevoke';

// Solo dati inventati: nessuna chiamata vera a Google.
const base = { apiKey: 'chiave web/finta', idToken: 'id-token-finto', authorizationCode: 'codice-finto' };
const response = (ok: boolean) => ({ ok }) as Response;

describe('revokeAppleAuthorizationCode', () => {
  it('manda il codice di autorizzazione alla REST accounts:revokeToken, come l’SDK iOS', async () => {
    const fetchImpl = jest.fn(async () => response(true));
    await expect(
      revokeAppleAuthorizationCode({ ...base, bundleId: 'com.siciliahost.app', fetchImpl: fetchImpl as unknown as typeof fetch })
    ).resolves.toBe(true);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://identitytoolkit.googleapis.com/v2/accounts:revokeToken?key=chiave%20web%2Ffinta');
    expect(init.method).toBe('POST');
    expect(init.headers).toEqual({ 'Content-Type': 'application/json', 'X-Ios-Bundle-Identifier': 'com.siciliahost.app' });
    expect(JSON.parse(String(init.body))).toEqual({
      providerId: 'apple.com',
      tokenType: 'CODE',
      token: 'codice-finto',
      idToken: 'id-token-finto',
    });
  });

  it('senza bundle id non manda l’intestazione di iOS', async () => {
    const fetchImpl = jest.fn(async () => response(true));
    await revokeAppleAuthorizationCode({ ...base, fetchImpl: fetchImpl as unknown as typeof fetch });
    const [, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(init.headers).toEqual({ 'Content-Type': 'application/json' });
  });

  it('false se il server rifiuta', async () => {
    const fetchImpl = jest.fn(async () => response(false));
    await expect(revokeAppleAuthorizationCode({ ...base, fetchImpl: fetchImpl as unknown as typeof fetch })).resolves.toBe(false);
  });

  it('false, senza lanciare, se la rete cade', async () => {
    const fetchImpl = jest.fn(async () => {
      throw new TypeError('Network request failed');
    });
    await expect(revokeAppleAuthorizationCode({ ...base, fetchImpl: fetchImpl as unknown as typeof fetch })).resolves.toBe(false);
  });

  it('non resta appesa: scade e annulla la richiesta anche se fetch ignora il segnale', async () => {
    jest.useFakeTimers();
    let signal: AbortSignal | undefined;
    const fetchImpl = jest.fn((_url: string, init: RequestInit) => {
      signal = init.signal ?? undefined;
      return new Promise<Response>(() => undefined);
    });
    const result = revokeAppleAuthorizationCode({ ...base, timeoutMs: 1000, fetchImpl: fetchImpl as unknown as typeof fetch });
    await jest.advanceTimersByTimeAsync(1000);
    await expect(result).resolves.toBe(false);
    expect(signal?.aborted).toBe(true);
    jest.useRealTimers();
  });

  it('senza codice o senza chiave non chiama la rete', async () => {
    const fetchImpl = jest.fn(async () => response(true));
    const impl = fetchImpl as unknown as typeof fetch;
    await expect(revokeAppleAuthorizationCode({ ...base, authorizationCode: null, fetchImpl: impl })).resolves.toBe(false);
    await expect(revokeAppleAuthorizationCode({ ...base, apiKey: '', fetchImpl: impl })).resolves.toBe(false);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
