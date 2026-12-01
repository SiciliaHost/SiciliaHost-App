// «Elimina account»: il server vuole un accesso di pochi minuti fa (recent-login-required), per
// ogni provider, quindi prima ci si riautentica. Per chi usa Apple si revoca anche il consenso.
// Modulo puro: le chiamate vere arrivano da fuori (deleteAccountDeps.ts).
import { toApiError } from '@/api/errors';
import { authErrorKey } from '@/site/authErrors';

import { isUserCancel } from './authForm';

export type ReauthMethod = 'apple' | 'password' | 'google' | 'unavailable';

/** `available` = ciò che su questo telefono funziona (authProviders di @/config). */
export function reauthMethod(providerIds: string[], available: { apple: boolean; google: boolean }): ReauthMethod {
  // Apple per primo: è l'unica occasione per avere il codice con cui revocarne il consenso.
  if (providerIds.includes('apple.com') && available.apple) return 'apple';
  if (providerIds.includes('password')) return 'password';
  if (providerIds.includes('google.com') && available.google) return 'google';
  return 'unavailable';
}

export interface DeleteDeps {
  reauthPassword(password: string): Promise<void>;
  reauthGoogle(): Promise<void>;
  reauthApple(): Promise<{ authorizationCode: string | null }>;
  freshIdToken(): Promise<string>;
  revokeApple(authorizationCode: string | null, idToken: string): Promise<boolean>;
  deleteAccount(): Promise<void>;
  signOut(): Promise<void>;
}

export type DeleteResult =
  | { status: 'deleted'; appleRevoked: boolean | null }
  | { status: 'cancelled' }
  /** `messageKey` è una chiave completa del catalogo. */
  | { status: 'error'; messageKey: string };

const failed = (messageKey: string): DeleteResult => ({ status: 'error', messageKey });

function reauthFailure(error: unknown): DeleteResult {
  if (isUserCancel(error)) return { status: 'cancelled' };
  // Confermato con un account diverso da quello con cui si è entrati.
  if ((error as { code?: unknown } | null)?.code === 'auth/user-mismatch') return failed('app.account.delete.userMismatch');
  return failed(`auth.errors.${authErrorKey(error)}`);
}

export async function runDeleteAccount(method: ReauthMethod, password: string, deps: DeleteDeps): Promise<DeleteResult> {
  if (method === 'unavailable') return failed('app.account.delete.unavailable');

  let appleCode: string | null = null;
  let idToken: string;
  try {
    if (method === 'apple') appleCode = (await deps.reauthApple()).authorizationCode;
    else if (method === 'google') await deps.reauthGoogle();
    else await deps.reauthPassword(password);
    // Il token deve portare l'accesso appena rifatto.
    idToken = await deps.freshIdToken();
  } catch (error) {
    return reauthFailure(error);
  }

  // Prima di eliminare, perché la revoca vuole un account ancora vivo. Se poi l'eliminazione è
  // rifiutata, resta revocato solo il consenso Apple: al prossimo accesso lo richiede di nuovo.
  const appleRevoked = method === 'apple' ? await deps.revokeApple(appleCode, idToken).catch(() => false) : null;

  try {
    await deps.deleteAccount();
  } catch (error) {
    const { key } = toApiError(error);
    return failed(key === 'owns-properties' ? 'app.account.delete.ownsProperties' : `app.core.errors.${key}`);
  }
  await deps.signOut().catch(() => undefined);
  return { status: 'deleted', appleRevoked };
}
