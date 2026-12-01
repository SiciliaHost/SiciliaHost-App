// Ogni errore di rete o del backend diventa una CHIAVE di messaggio (app.core.errors.<chiave>):
// nessuna schermata mostra testo d'errore grezzo. Modulo puro, senza Firebase.

export const API_ERROR_KEYS = [
  'network',
  'timeout',
  'not-found',
  'unauthenticated',
  'email-not-verified',
  'recent-login-required',
  'permission-denied',
  'invalid-argument',
  'rate-limited',
  'unavailable',
  'payment-details',
  'owns-properties',
  'staff-account',
  'dates-unavailable',
  'promo-invalid',
  'too-many-guests',
  'own-property',
  'booking-not-confirmed',
  'stay-ended',
  'generic',
] as const;

export type ApiErrorKey = (typeof API_ERROR_KEYS)[number];
export type ErrorMessageKey = `app.core.errors.${ApiErrorKey}`;

export interface ApiErrorInfo {
  /** Codice originale («functions/not-found», «auth/…»). */
  code?: string;
  /** Messaggio originale del server: serve alla logica, non si mostra. */
  message?: string;
  details?: unknown;
  /** Stato HTTP degli endpoint pubblici. */
  status?: number;
}

export class ApiError extends Error {
  readonly key: ApiErrorKey;
  readonly code?: string;
  readonly details?: unknown;
  readonly status?: number;

  constructor(key: ApiErrorKey, info: ApiErrorInfo = {}) {
    super(info.message ?? key);
    this.name = 'ApiError';
    this.key = key;
    this.code = info.code;
    this.details = info.details;
    this.status = info.status;
  }
}

// `details.reason` impostato dalle Functions.
const BY_REASON: Record<string, ApiErrorKey> = {
  'payment-details': 'payment-details',
  'owns-properties': 'owns-properties',
  'own-property': 'own-property',
  rate: 'rate-limited',
};

// Messaggi esatti che fanno parte del contratto delle callable (functions/src del sito).
const BY_MESSAGE: Record<string, ApiErrorKey> = {
  'email-not-verified': 'email-not-verified',
  'recent-login-required': 'recent-login-required',
  'Dates not available': 'dates-unavailable',
  'Promotion code is not valid or has expired': 'promo-invalid',
  'Too many guests for this property': 'too-many-guests',
  'Staff accounts cannot be deleted here': 'staff-account',
  'The booking is not confirmed': 'booking-not-confirmed',
  'The stay has ended': 'stay-ended',
};

const BY_CODE: Record<string, ApiErrorKey> = {
  'functions/not-found': 'not-found',
  'functions/unauthenticated': 'unauthenticated',
  'functions/permission-denied': 'permission-denied',
  'functions/invalid-argument': 'invalid-argument',
  'functions/out-of-range': 'invalid-argument',
  'functions/resource-exhausted': 'rate-limited',
  'functions/unavailable': 'unavailable',
  'functions/deadline-exceeded': 'timeout',
  'auth/network-request-failed': 'network',
  'auth/too-many-requests': 'rate-limited',
  'auth/requires-recent-login': 'recent-login-required',
};

export function httpErrorKey(status: number): ApiErrorKey {
  if (status === 404) return 'not-found';
  if (status === 429) return 'rate-limited';
  if (status === 401) return 'unauthenticated';
  if (status === 403) return 'permission-denied';
  if (status === 400) return 'invalid-argument';
  if (status >= 500) return 'unavailable';
  return 'generic';
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  const raw = (typeof error === 'object' && error !== null ? error : {}) as {
    name?: unknown;
    code?: unknown;
    message?: unknown;
    details?: unknown;
  };
  const code = typeof raw.code === 'string' ? raw.code : undefined;
  const message = typeof raw.message === 'string' ? raw.message : undefined;
  const info: ApiErrorInfo = { code, message, details: raw.details };
  const reason = (raw.details as { reason?: unknown } | null | undefined)?.reason;

  if (typeof reason === 'string' && Object.hasOwn(BY_REASON, reason)) return new ApiError(BY_REASON[reason], info);
  if (code?.startsWith('functions/') && message && Object.hasOwn(BY_MESSAGE, message)) return new ApiError(BY_MESSAGE[message], info);
  // Quando la richiesta non parte nemmeno, l'SDK delle Functions lancia «internal» con messaggio
  // «internal»; un errore vero del server arriva invece come «INTERNAL».
  if (code === 'functions/internal') return new ApiError(message === 'internal' ? 'network' : 'generic', info);
  if (code && Object.hasOwn(BY_CODE, code)) return new ApiError(BY_CODE[code], info);
  if (raw.name === 'AbortError') return new ApiError('timeout', info);
  if (error instanceof TypeError && /network request failed|failed to fetch|fetch failed/i.test(error.message)) {
    return new ApiError('network', info);
  }
  return new ApiError('generic', info);
}

export function errorMessageKey(error: unknown): ErrorMessageKey {
  return `app.core.errors.${toApiError(error).key}`;
}
