// La sessione dell'account del viaggiatore (app Firebase di default). Il Guest Hub aperto con
// codice ha una sessione a parte e non passa di qui.
import { onAuthStateChanged, signOut as firebaseSignOut, type User } from 'firebase/auth';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { accountAuth } from '@/api/firebase';

export interface AuthContextValue {
  user: User | null;
  /** true finché la sessione salvata sul telefono non è stata riletta. */
  loading: boolean;
  emailVerified: boolean;
  signOut(): Promise<void>;
  /**
   * Dopo la verifica dell'email nel browser, PRIMA di qualunque callable: rilegge l'utente e
   * rinnova il token, altrimenti il vecchio token dà «email-not-verified» (specifica §9-bis).
   */
  refreshUser(): Promise<User | null>;
}

// `User` è un oggetto che Firebase modifica sul posto: emailVerified si copia qui perché un suo
// cambiamento ridisegni le schermate.
interface Session {
  user: User | null;
  loading: boolean;
  emailVerified: boolean;
}

const sessionOf = (user: User | null): Session => ({ user, loading: false, emailVerified: user?.emailVerified ?? false });

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>({ user: null, loading: true, emailVerified: false });

  useEffect(() => onAuthStateChanged(accountAuth(), (user) => setSession(sessionOf(user))), []);

  const signOut = useCallback(() => firebaseSignOut(accountAuth()), []);

  const refreshUser = useCallback(async () => {
    const current = accountAuth().currentUser;
    if (!current) return null;
    await current.reload();
    await current.getIdToken(true);
    const user = accountAuth().currentUser;
    setSession(sessionOf(user));
    return user;
  }, []);

  const value = useMemo(() => ({ ...session, signOut, refreshUser }), [session, signOut, refreshUser]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth richiede <AuthProvider>');
  return value;
}
