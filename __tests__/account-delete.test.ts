import { ApiError } from '@/api/errors';
import { reauthMethod, runDeleteAccount, type DeleteDeps } from '@/features/account/deleteAccount';

const all = { apple: true, google: true };
const none = { apple: false, google: false };

function deps(overrides: Partial<DeleteDeps> = {}) {
  const calls: string[] = [];
  const base: DeleteDeps = {
    reauthPassword: async (password) => void calls.push(`password:${password}`),
    reauthGoogle: async () => void calls.push('google'),
    reauthApple: async () => {
      calls.push('apple');
      return { authorizationCode: 'codice-finto' };
    },
    freshIdToken: async () => {
      calls.push('token');
      return 'id-token-finto';
    },
    revokeApple: async (code, idToken) => {
      calls.push(`revoke:${code}:${idToken}`);
      return true;
    },
    deleteAccount: async () => void calls.push('delete'),
    signOut: async () => void calls.push('signOut'),
  };
  return { calls, deps: { ...base, ...overrides } };
}

const firebaseError = (code: string) => Object.assign(new Error(code), { code });
const fail = (error: unknown) => async () => {
  throw error;
};

describe('reauthMethod', () => {
  it('preferisce Apple quando c’è, perché va revocato', () => {
    expect(reauthMethod(['password', 'apple.com'], all)).toBe('apple');
    expect(reauthMethod(['apple.com'], all)).toBe('apple');
  });
  it('poi la password, poi Google', () => {
    expect(reauthMethod(['google.com', 'password'], all)).toBe('password');
    expect(reauthMethod(['google.com'], all)).toBe('google');
    expect(reauthMethod(['password', 'apple.com'], none)).toBe('password');
  });
  it('se il provider non è utilizzabile su questo telefono lo dice', () => {
    expect(reauthMethod(['apple.com'], none)).toBe('unavailable');
    expect(reauthMethod(['google.com'], none)).toBe('unavailable');
    expect(reauthMethod([], all)).toBe('unavailable');
  });
});

describe('runDeleteAccount', () => {
  it('password: riautentica, elimina, esce', async () => {
    const { calls, deps: d } = deps();
    await expect(runDeleteAccount('password', 'segreta123', d)).resolves.toEqual({ status: 'deleted', appleRevoked: null });
    expect(calls).toEqual(['password:segreta123', 'token', 'delete', 'signOut']);
  });

  it('Google: riautentica con Google', async () => {
    const { calls, deps: d } = deps();
    await runDeleteAccount('google', '', d);
    expect(calls).toEqual(['google', 'token', 'delete', 'signOut']);
  });

  it('Apple: revoca con il codice appena ottenuto, PRIMA di eliminare', async () => {
    const { calls, deps: d } = deps();
    await expect(runDeleteAccount('apple', '', d)).resolves.toEqual({ status: 'deleted', appleRevoked: true });
    expect(calls).toEqual(['apple', 'token', 'revoke:codice-finto:id-token-finto', 'delete', 'signOut']);
  });

  it.each([
    ['risponde no', async () => false],
    ['lancia', fail(new Error('rete'))],
  ])('se la revoca %s l’account si elimina lo stesso', async (_label, revokeApple) => {
    const { calls, deps: d } = deps({ revokeApple: revokeApple as DeleteDeps['revokeApple'] });
    await expect(runDeleteAccount('apple', '', d)).resolves.toEqual({ status: 'deleted', appleRevoked: false });
    expect(calls).toContain('delete');
  });

  it('nessun metodo utilizzabile: non elimina', async () => {
    const { calls, deps: d } = deps();
    await expect(runDeleteAccount('unavailable', '', d)).resolves.toEqual({
      status: 'error',
      messageKey: 'app.account.delete.unavailable',
    });
    expect(calls).toEqual([]);
  });

  it.each(['ERR_REQUEST_CANCELED', 'SIGN_IN_CANCELLED'])('annullare il foglio di accesso (%s) non è un errore', async (code) => {
    const { calls, deps: d } = deps({ reauthApple: fail(firebaseError(code)) });
    await expect(runDeleteAccount('apple', '', d)).resolves.toEqual({ status: 'cancelled' });
    expect(calls).toEqual([]);
  });

  it.each([
    ['auth/wrong-password', 'auth.errors.invalidCredentials'],
    ['auth/invalid-credential', 'auth.errors.invalidCredentials'],
    ['auth/too-many-requests', 'auth.errors.tooManyRequests'],
    ['auth/network-request-failed', 'auth.errors.network'],
    ['auth/user-mismatch', 'app.account.delete.userMismatch'],
  ])('riautenticazione fallita %s -> %s, senza eliminare', async (code, messageKey) => {
    const { calls, deps: d } = deps({ reauthPassword: fail(firebaseError(code)) });
    await expect(runDeleteAccount('password', 'x', d)).resolves.toEqual({ status: 'error', messageKey });
    expect(calls).toEqual([]);
  });

  it.each([
    ['owns-properties', 'app.account.delete.ownsProperties'],
    ['recent-login-required', 'app.core.errors.recent-login-required'],
    ['staff-account', 'app.core.errors.staff-account'],
    ['network', 'app.core.errors.network'],
  ] as const)('errore %s della callable -> %s, la sessione resta', async (key, messageKey) => {
    const { calls, deps: d } = deps({ deleteAccount: fail(new ApiError(key)) });
    await expect(runDeleteAccount('password', 'x', d)).resolves.toEqual({ status: 'error', messageKey });
    expect(calls).not.toContain('signOut');
  });

  it('se l’uscita fallisce dopo l’eliminazione, l’account è comunque eliminato', async () => {
    const { deps: d } = deps({ signOut: fail(new Error('x')) });
    await expect(runDeleteAccount('password', 'x', d)).resolves.toMatchObject({ status: 'deleted' });
  });
});
