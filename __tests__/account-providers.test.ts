import { createDeleteDeps } from '@/features/account/deleteAccountDeps';
import { profilePreview, profileSectionVisible, PROFILE_SECTIONS, type ProfileMenuState } from '@/features/account/profileMenu';
import { appleAuthorization, googleCredential, signInWithApple } from '@/features/account/providers';

const mockAppleSignIn = jest.fn();
jest.mock('expo-apple-authentication', () => ({
  signInAsync: (options: unknown) => mockAppleSignIn(options),
  AppleAuthenticationScope: { FULL_NAME: 0, EMAIL: 1 },
}));
jest.mock('expo-crypto', () => ({
  getRandomBytes: (size: number) => new Uint8Array(size).fill(10),
  digestStringAsync: async (_algorithm: string, value: string) => `sha256(${value})`,
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
}));

const mockGoogleSignIn = jest.fn();
const mockConfigure = jest.fn();
jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {
    configure: (options: unknown) => mockConfigure(options),
    hasPlayServices: async () => true,
    signIn: () => mockGoogleSignIn(),
    signOut: async () => null,
  },
}));

const mockSignInWithCredential = jest.fn();
const mockReauthenticate = jest.fn(async (_user: unknown, _credential: unknown) => undefined);
const mockUpdateProfile = jest.fn(async (_user: unknown, _profile: unknown) => undefined);
jest.mock('firebase/auth', () => ({
  signInWithCredential: (...args: unknown[]) => mockSignInWithCredential(...args),
  reauthenticateWithCredential: (user: unknown, credential: unknown) => mockReauthenticate(user, credential),
  updateProfile: (user: unknown, profile: unknown) => mockUpdateProfile(user, profile),
  signOut: async () => undefined,
  EmailAuthProvider: { credential: (email: string, password: string) => ({ kind: 'password', email, password }) },
  GoogleAuthProvider: { credential: (idToken: string) => ({ kind: 'google', idToken }) },
  OAuthProvider: function (mockProviderId: string) {
    return { credential: (mockOptions: object) => ({ providerId: mockProviderId, ...mockOptions }) };
  },
}));
jest.mock('@/api/firebase', () => ({ accountAuth: () => ({ languageCode: null }) }));
jest.mock('@/api', () => ({ deleteMyAccount: jest.fn(async () => undefined) }));

const appleResult = {
  identityToken: 'identity-finto',
  authorizationCode: 'codice-finto',
  fullName: { givenName: 'Ada', familyName: 'Prova' },
};
const nonce = '0a'.repeat(32);

beforeEach(() => {
  jest.clearAllMocks();
  mockAppleSignIn.mockResolvedValue(appleResult);
});

describe('Apple', () => {
  it('manda ad Apple l’impronta del nonce e tiene quello in chiaro per Firebase', async () => {
    const result = await appleAuthorization();
    expect(mockAppleSignIn).toHaveBeenCalledWith({ requestedScopes: [0, 1], nonce: `sha256(${nonce})` });
    expect(result).toEqual({
      identityToken: 'identity-finto',
      rawNonce: nonce,
      authorizationCode: 'codice-finto',
      fullName: 'Ada Prova',
    });
  });

  it('senza identity token è un errore', async () => {
    mockAppleSignIn.mockResolvedValue({ ...appleResult, identityToken: null });
    await expect(appleAuthorization()).rejects.toThrow();
  });

  it('accede a Firebase e, al primo accesso, salva il nome che Apple dà una volta sola', async () => {
    const user = { displayName: null };
    mockSignInWithCredential.mockResolvedValue({ user });
    await signInWithApple('it');
    expect(mockSignInWithCredential).toHaveBeenCalledWith(expect.anything(), {
      providerId: 'apple.com',
      idToken: 'identity-finto',
      rawNonce: nonce,
    });
    expect(mockUpdateProfile).toHaveBeenCalledWith(user, { displayName: 'Ada Prova' });
  });

  it('non sovrascrive un nome già presente', async () => {
    mockSignInWithCredential.mockResolvedValue({ user: { displayName: 'Già Scelto' } });
    await signInWithApple('it');
    expect(mockUpdateProfile).not.toHaveBeenCalled();
  });
});

describe('Google', () => {
  it('trasforma l’id token in credenziale Firebase', async () => {
    mockGoogleSignIn.mockResolvedValue({ type: 'success', data: { idToken: 'google-finto' } });
    await expect(googleCredential()).resolves.toEqual({ kind: 'google', idToken: 'google-finto' });
    expect(mockConfigure).toHaveBeenCalled();
  });

  it('annullato diventa un errore riconoscibile come annullamento', async () => {
    mockGoogleSignIn.mockResolvedValue({ type: 'cancelled', data: null });
    await expect(googleCredential()).rejects.toMatchObject({ code: 'SIGN_IN_CANCELLED' });
  });
});

describe('dipendenze dell’eliminazione', () => {
  const user = { email: 'prova@example.com', getIdToken: jest.fn(async () => 'token-fresco') };

  it('la password riautentica con l’email dell’account', async () => {
    await createDeleteDeps(user as never, async () => undefined).reauthPassword('segreta123');
    expect(mockReauthenticate).toHaveBeenCalledWith(user, {
      kind: 'password',
      email: 'prova@example.com',
      password: 'segreta123',
    });
  });

  it('Apple riautentica e restituisce il codice per la revoca', async () => {
    await expect(createDeleteDeps(user as never, async () => undefined).reauthApple()).resolves.toEqual({
      authorizationCode: 'codice-finto',
    });
    expect(mockReauthenticate).toHaveBeenCalledWith(user, expect.objectContaining({ providerId: 'apple.com' }));
  });

  it('il token è forzato a nuovo', async () => {
    await expect(createDeleteDeps(user as never, async () => undefined).freshIdToken()).resolves.toBe('token-fresco');
    expect(user.getIdToken).toHaveBeenCalledWith(true);
  });
});

describe('menu del profilo', () => {
  const text = (key: string, values?: Record<string, unknown>) => (values ? `${key}:${JSON.stringify(values)}` : key);
  const state: ProfileMenuState = { signedIn: true, verified: true, email: 'prova@example.com', languageName: 'Italiano', unread: 0 };

  it('ha le categorie richieste, nell’ordine', () => {
    expect(PROFILE_SECTIONS).toEqual(['stays', 'account', 'language', 'messages', 'info', 'host']);
  });

  it('da disconnessi restano lingua, informazioni e diventa host', () => {
    expect(PROFILE_SECTIONS.filter((id) => profileSectionVisible(id, false))).toEqual(['language', 'info', 'host']);
    expect(PROFILE_SECTIONS.filter((id) => profileSectionVisible(id, true))).toEqual(PROFILE_SECTIONS);
  });

  it('le anteprime mostrano dati veri', () => {
    expect(profilePreview('account', state, text).lines).toEqual(['prova@example.com', 'app.account.profile.accountPreview']);
    expect(profilePreview('language', state, text).lines).toEqual(['Italiano']);
    expect(profilePreview('messages', state, text)).toEqual({ lines: ['app.account.profile.messagesPreview'], alert: null });
  });

  it('Messaggi avvisa quante conversazioni sono da leggere', () => {
    expect(profilePreview('messages', { ...state, unread: 2 }, text).alert).toBe('app.account.profile.unread:{"count":2}');
  });

  it('senza email verificata Account e Messaggi lo dicono', () => {
    const pending = { ...state, verified: false, unread: 3 };
    expect(profilePreview('account', pending, text).alert).toBe('app.account.profile.verifyPreview');
    expect(profilePreview('messages', pending, text)).toEqual({ lines: ['app.account.profile.verifyPreview'], alert: null });
  });
});
