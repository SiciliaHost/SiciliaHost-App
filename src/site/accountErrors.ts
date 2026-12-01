// File copiato dal sito (SiciliaHost, ref 5d265c80c123b154929700e92fc90c6b93549b29): site/src/lib/accountErrors.ts
// NON modificare a mano: si rigenera con `npm run sync:site`.
// site/src/lib/accountErrors.ts

// The Functions client surfaces the server's HttpsError as { code: 'functions/<code>', message }.
// These two messages are part of the account callables' contract (see functions/src/account).
function is(err: unknown, code: string, message: string): boolean {
  const e = err as { code?: unknown; message?: unknown } | null;
  return e?.code === code && e?.message === message;
}

export function isEmailNotVerifiedError(err: unknown): boolean {
  return is(err, 'functions/permission-denied', 'email-not-verified');
}

export function isRecentLoginRequiredError(err: unknown): boolean {
  return is(err, 'functions/failed-precondition', 'recent-login-required');
}
