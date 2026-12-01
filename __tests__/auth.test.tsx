import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { AuthProvider, useAuth } from '@/auth';

type FakeUser = { email: string; emailVerified: boolean; reload: jest.Mock; getIdToken: jest.Mock };

const mockAuth: { currentUser: FakeUser | null } = { currentUser: null };
let mockListener: (user: FakeUser | null) => void = () => undefined;
const mockSignOut = jest.fn(async (_auth: unknown) => {
  mockAuth.currentUser = null;
  mockListener(null);
});
const mockUnsubscribe = jest.fn();

jest.mock('@/api/firebase', () => ({ accountAuth: () => mockAuth, guestHubAuth: () => ({ guest: true }) }));
jest.mock('firebase/auth', () => ({
  onAuthStateChanged: (_auth: unknown, next: (user: FakeUser | null) => void) => {
    mockListener = next;
    return mockUnsubscribe;
  },
  signOut: (auth: unknown) => mockSignOut(auth),
}));

const wrapper = ({ children }: { children: ReactNode }) => <AuthProvider>{children}</AuthProvider>;
const user = (emailVerified: boolean): FakeUser => ({
  email: 'prova@example.com',
  emailVerified,
  reload: jest.fn(async () => {
    mockAuth.currentUser!.emailVerified = true;
  }),
  getIdToken: jest.fn(async () => 'token'),
});
const signIn = (value: FakeUser | null) =>
  act(() => {
    mockAuth.currentUser = value;
    mockListener(value);
  });

beforeEach(() => {
  mockAuth.currentUser = null;
  jest.clearAllMocks();
});

describe('useAuth', () => {
  it('carica finché Firebase non ha riletto la sessione salvata', async () => {
    const { result } = await renderHook(() => useAuth(), { wrapper });
    expect(result.current).toMatchObject({ loading: true, user: null, emailVerified: false });
    await signIn(null);
    expect(result.current).toMatchObject({ loading: false, user: null });
  });

  it('espone utente ed email verificata', async () => {
    const { result } = await renderHook(() => useAuth(), { wrapper });
    await signIn(user(true));
    expect(result.current.user?.email).toBe('prova@example.com');
    expect(result.current.emailVerified).toBe(true);
  });

  it('refreshUser rilegge l’utente, rinnova il token e aggiorna la schermata (§9-bis)', async () => {
    const { result } = await renderHook(() => useAuth(), { wrapper });
    const account = user(false);
    await signIn(account);
    expect(result.current.emailVerified).toBe(false);
    await act(async () => {
      await result.current.refreshUser();
    });
    expect(account.reload).toHaveBeenCalled();
    expect(account.getIdToken).toHaveBeenCalledWith(true);
    expect(result.current.emailVerified).toBe(true);
  });

  it('refreshUser senza accesso restituisce null', async () => {
    const { result } = await renderHook(() => useAuth(), { wrapper });
    await signIn(null);
    await expect(result.current.refreshUser()).resolves.toBeNull();
  });

  it('esce solo dall’account, non dal Guest Hub', async () => {
    const { result } = await renderHook(() => useAuth(), { wrapper });
    await signIn(user(true));
    await act(async () => {
      await result.current.signOut();
    });
    expect(mockSignOut).toHaveBeenCalledTimes(1);
    expect(mockSignOut).toHaveBeenCalledWith(mockAuth);
    expect(result.current.user).toBeNull();
  });

  it('smette di ascoltare quando si smonta', async () => {
    const { unmount } = await renderHook(() => useAuth(), { wrapper });
    await unmount();
    expect(mockUnsubscribe).toHaveBeenCalled();
  });

  it('senza AuthProvider avvisa subito', async () => {
    const silence = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(renderHook(() => useAuth())).rejects.toThrow('AuthProvider');
    silence.mockRestore();
  });
});
