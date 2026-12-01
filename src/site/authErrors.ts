// File copiato dal sito (SiciliaHost, ref 5d265c80c123b154929700e92fc90c6b93549b29): site/src/lib/authErrors.ts
// NON modificare a mano: si rigenera con `npm run sync:site`.
// site/src/lib/authErrors.ts

// Keys under the `auth.errors` messages namespace.
export type AuthErrorKey =
  | 'invalidCredentials'
  | 'emailInUse'
  | 'weakPassword'
  | 'invalidEmail'
  | 'tooManyRequests'
  | 'network'
  | 'requiresRecentLogin'
  | 'generic';

// "Wrong password" and "no such account" deliberately share one message: telling them apart
// would let anyone probe which emails have an account.
export function authErrorKey(err: unknown): AuthErrorKey {
  const code = (err as { code?: unknown } | null)?.code;
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
    case 'auth/invalid-login-credentials':
      return 'invalidCredentials';
    case 'auth/email-already-in-use':
      return 'emailInUse';
    case 'auth/weak-password':
      return 'weakPassword';
    case 'auth/invalid-email':
      return 'invalidEmail';
    case 'auth/too-many-requests':
      return 'tooManyRequests';
    case 'auth/network-request-failed':
      return 'network';
    case 'auth/requires-recent-login':
      return 'requiresRecentLogin';
    default:
      return 'generic';
  }
}
