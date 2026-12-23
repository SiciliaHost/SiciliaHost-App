// File copiato dal sito (SiciliaHost, ref 7bdfba1f7e0a926d9aef31ce81ba07feb85aa751): site/src/lib/accountErrors.ts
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
