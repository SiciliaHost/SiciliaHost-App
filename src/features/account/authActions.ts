// Accesso con email e password. Le email di Firebase partono nella lingua di `languageCode`: va
// impostata prima di ogni invio.
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  updateProfile,
} from 'firebase/auth';

import { updateMyProfile, type AppLanguage } from '@/api';
import { accountAuth } from '@/api/firebase';

function authIn(language: AppLanguage) {
  const auth = accountAuth();
  auth.languageCode = language;
  return auth;
}

export async function login(email: string, password: string, language: AppLanguage): Promise<void> {
  await signInWithEmailAndPassword(authIn(language), email.trim(), password);
}

export interface Registration {
  name: string;
  email: string;
  password: string;
}

export async function register({ name, email, password }: Registration, language: AppLanguage): Promise<void> {
  const { user } = await createUserWithEmailAndPassword(authIn(language), email.trim(), password);
  // Da qui l'account esiste e l'accesso è fatto: il resto è «se va, va». L'avviso di verifica
  // permette di rimandare l'email, quindi nessuno resta bloccato con un errore.
  await updateProfile(user, { displayName: name.trim() }).catch(() => undefined);
  await sendEmailVerification(user).catch(() => undefined);
  await updateMyProfile(language).catch(() => undefined);
}

export async function requestPasswordReset(email: string, language: AppLanguage): Promise<void> {
  await sendPasswordResetEmail(authIn(language), email.trim());
}

export async function resendVerification(language: AppLanguage): Promise<void> {
  const { currentUser } = authIn(language);
  if (currentUser) await sendEmailVerification(currentUser);
}
