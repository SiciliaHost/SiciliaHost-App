import { ApiError } from '@/api/errors';
import { login, register, requestPasswordReset, resendVerification } from '@/features/account/authActions';
import { canSubmitLogin, MIN_PASSWORD_LENGTH, registerProblem, resetOutcome } from '@/features/account/authForm';
import { withVerifiedToken } from '@/features/account/verifiedToken';

const mockCalls: string[] = [];
const mockAuth: { languageCode: string | null; currentUser: { getIdToken: jest.Mock } | null } = {
  languageCode: null,
  currentUser: null,
};
const mockCreate = jest.fn();
const mockSignIn = jest.fn(async () => undefined);
const mockUpdateProfile = jest.fn();
const mockSendVerification = jest.fn();
const mockSendReset = jest.fn();
const mockUpdateMyProfile = jest.fn();

jest.mock('@/api/firebase', () => ({ accountAuth: () => mockAuth }));
jest.mock('@/api', () => ({
  ...jest.requireActual('@/api/errors'),
  updateMyProfile: (language: string) => mockUpdateMyProfile(language),
}));
jest.mock('firebase/auth', () => ({
  createUserWithEmailAndPassword: (...args: unknown[]) => mockCreate(...args),
  signInWithEmailAndPassword: (...args: unknown[]) => (mockSignIn as jest.Mock)(...args),
  updateProfile: (...args: unknown[]) => mockUpdateProfile(...args),
  sendEmailVerification: (...args: unknown[]) => mockSendVerification(...args),
  sendPasswordResetEmail: (...args: unknown[]) => mockSendReset(...args),
}));

const firebaseError = (code: string) => Object.assign(new Error(code), { code });

beforeEach(() => {
  jest.clearAllMocks();
  mockCalls.length = 0;
  mockAuth.languageCode = null;
  mockAuth.currentUser = null;
  mockCreate.mockImplementation(async () => {
    mockCalls.push('create');
    return { user: { email: 'prova@example.com' } };
  });
  mockUpdateProfile.mockImplementation(async () => void mockCalls.push('name'));
  mockSendVerification.mockImplementation(async () => void mockCalls.push(`verify:${mockAuth.languageCode}`));
  mockSendReset.mockImplementation(async () => void mockCalls.push(`reset:${mockAuth.languageCode}`));
  mockUpdateMyProfile.mockImplementation(async (language: string) => void mockCalls.push(`profile:${language}`));
});

describe('withVerifiedToken', () => {
  it('rinnova il token e ritenta una sola volta dopo email-not-verified', async () => {
    const refresh = jest.fn(async () => undefined);
    const fn = jest.fn().mockRejectedValueOnce(new ApiError('email-not-verified')).mockResolvedValue('ok');
    await expect(withVerifiedToken(fn, refresh)).resolves.toBe('ok');
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('se il secondo tentativo fallisce ancora, lancia', async () => {
    const refresh = jest.fn(async () => undefined);
    const fn = jest.fn().mockRejectedValue(new ApiError('email-not-verified'));
    await expect(withVerifiedToken(fn, refresh)).rejects.toMatchObject({ key: 'email-not-verified' });
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('non ritenta gli altri errori', async () => {
    const refresh = jest.fn(async () => undefined);
    const fn = jest.fn().mockRejectedValue(new ApiError('network'));
    await expect(withVerifiedToken(fn, refresh)).rejects.toMatchObject({ key: 'network' });
    expect(refresh).not.toHaveBeenCalled();
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('senza refresh esplicito rinnova il token dell’utente connesso', async () => {
    mockAuth.currentUser = { getIdToken: jest.fn(async () => 'nuovo') };
    const fn = jest.fn().mockRejectedValueOnce(new ApiError('email-not-verified')).mockResolvedValue(1);
    await expect(withVerifiedToken(fn)).resolves.toBe(1);
    expect(mockAuth.currentUser.getIdToken).toHaveBeenCalledWith(true);
  });
});

describe('regole dei moduli', () => {
  it('l’accesso chiede email e password', () => {
    expect(canSubmitLogin('  ', 'x')).toBe(false);
    expect(canSubmitLogin('prova@example.com', '')).toBe(false);
    expect(canSubmitLogin('prova@example.com', 'x')).toBe(true);
  });

  it('la registrazione chiede nome, email, password di 8 caratteri e consenso', () => {
    const full = { name: 'Ada', email: 'prova@example.com', password: 'a'.repeat(MIN_PASSWORD_LENGTH), consent: true };
    expect(registerProblem(full)).toBeNull();
    expect(registerProblem({ ...full, name: ' ' })).toBe('incomplete');
    expect(registerProblem({ ...full, consent: false })).toBe('incomplete');
    expect(registerProblem({ ...full, password: 'corta' })).toBe('passwordTooShort');
  });

  it('il recupero password non rivela se l’account esiste', () => {
    expect(resetOutcome(firebaseError('auth/user-not-found'))).toEqual({ sent: true });
    expect(resetOutcome(firebaseError('auth/boh'))).toEqual({ sent: true });
    expect(resetOutcome(firebaseError('auth/network-request-failed'))).toEqual({ sent: false, errorKey: 'network' });
    expect(resetOutcome(firebaseError('auth/invalid-email'))).toEqual({ sent: false, errorKey: 'invalidEmail' });
    expect(resetOutcome(firebaseError('auth/too-many-requests'))).toEqual({ sent: false, errorKey: 'tooManyRequests' });
  });
});

describe('azioni di accesso', () => {
  it('login toglie gli spazi dall’email', async () => {
    await login('  prova@example.com ', 'segreta123', 'fr');
    expect(mockSignIn).toHaveBeenCalledWith(mockAuth, 'prova@example.com', 'segreta123');
    expect(mockAuth.languageCode).toBe('fr');
  });

  it('register crea, dà il nome, manda l’email nella lingua scelta e la salva', async () => {
    await register({ name: ' Ada ', email: 'prova@example.com', password: 'segreta123' }, 'pl');
    expect(mockCalls).toEqual(['create', 'name', 'verify:pl', 'profile:pl']);
    expect(mockUpdateProfile).toHaveBeenCalledWith(expect.anything(), { displayName: 'Ada' });
  });

  it('creato l’account, il resto è best effort', async () => {
    mockUpdateProfile.mockRejectedValue(new Error('x'));
    mockSendVerification.mockRejectedValue(new Error('x'));
    mockUpdateMyProfile.mockRejectedValue(new Error('x'));
    await expect(register({ name: 'Ada', email: 'prova@example.com', password: 'segreta123' }, 'it')).resolves.toBeUndefined();
  });

  it('se la creazione fallisce, lancia e non manda niente', async () => {
    mockCreate.mockRejectedValue(firebaseError('auth/email-already-in-use'));
    await expect(register({ name: 'Ada', email: 'prova@example.com', password: 'segreta123' }, 'it')).rejects.toMatchObject({
      code: 'auth/email-already-in-use',
    });
    expect(mockSendVerification).not.toHaveBeenCalled();
  });

  it('recupero e reinvio impostano la lingua delle email', async () => {
    await requestPasswordReset(' prova@example.com ', 'en');
    expect(mockCalls).toEqual(['reset:en']);
    mockAuth.currentUser = { getIdToken: jest.fn() };
    await resendVerification('fr');
    expect(mockCalls).toEqual(['reset:en', 'verify:fr']);
  });

  it('reinvio senza utente non fa niente', async () => {
    await resendVerification('it');
    expect(mockSendVerification).not.toHaveBeenCalled();
  });
});
