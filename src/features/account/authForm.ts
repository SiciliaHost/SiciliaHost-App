// Regole dei moduli di accesso, registrazione e recupero password (come sul sito). Modulo puro.
import { authErrorKey, type AuthErrorKey } from '@/site/authErrors';

export const MIN_PASSWORD_LENGTH = 8;

export const canSubmitLogin = (email: string, password: string): boolean => email.trim() !== '' && password !== '';

export interface RegisterFields {
  name: string;
  email: string;
  password: string;
  consent: boolean;
}

export function registerProblem({ name, email, password, consent }: RegisterFields): 'incomplete' | 'passwordTooShort' | null {
  if (name.trim() === '' || email.trim() === '' || password === '' || !consent) return 'incomplete';
  return password.length < MIN_PASSWORD_LENGTH ? 'passwordTooShort' : null;
}

// Firebase non dice se l'account esiste: «link inviato» per ogni esito, tranne quelli che chi
// scrive può correggere.
const RESET_VISIBLE: AuthErrorKey[] = ['network', 'invalidEmail', 'tooManyRequests'];

export function resetOutcome(error: unknown): { sent: true } | { sent: false; errorKey: AuthErrorKey } {
  const errorKey = authErrorKey(error);
  return RESET_VISIBLE.includes(errorKey) ? { sent: false, errorKey } : { sent: true };
}

// Chiudere il foglio di Apple o di Google è una scelta, non un errore da mostrare.
export function isUserCancel(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  return code === 'ERR_REQUEST_CANCELED' || code === 'SIGN_IN_CANCELLED';
}
