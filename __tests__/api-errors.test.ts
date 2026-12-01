import { API_ERROR_KEYS, ApiError, errorMessageKey, toApiError } from '@/api/errors';
import { isEmailNotVerifiedError, isRecentLoginRequiredError } from '@/site/accountErrors';
import { authErrorKey } from '@/site/authErrors';
import { APP_LANGUAGES } from '@/i18n/languages';
import { appCatalogs } from '@/i18n/messages';

const fn = (code: string, message = 'x', details?: unknown) => ({ code: `functions/${code}`, message, details });

describe('toApiError', () => {
  it.each([
    [fn('failed-precondition', 'This property cannot be booked online at the moment', { reason: 'payment-details' }), 'payment-details'],
    [fn('failed-precondition', 'owns-properties', { reason: 'owns-properties' }), 'owns-properties'],
    [fn('failed-precondition', 'You manage this property', { reason: 'own-property' }), 'own-property'],
    [fn('resource-exhausted', 'Too many messages, try again later', { reason: 'rate' }), 'rate-limited'],
    [fn('permission-denied', 'email-not-verified'), 'email-not-verified'],
    [fn('failed-precondition', 'recent-login-required'), 'recent-login-required'],
    [fn('failed-precondition', 'Dates not available'), 'dates-unavailable'],
    [fn('invalid-argument', 'Promotion code is not valid or has expired'), 'promo-invalid'],
    [fn('invalid-argument', 'Too many guests for this property'), 'too-many-guests'],
    [fn('failed-precondition', 'Staff accounts cannot be deleted here'), 'staff-account'],
    [fn('failed-precondition', 'The booking is not confirmed'), 'booking-not-confirmed'],
    [fn('failed-precondition', 'The stay has ended'), 'stay-ended'],
    [fn('not-found', 'Property not found'), 'not-found'],
    [fn('unauthenticated'), 'unauthenticated'],
    [fn('permission-denied'), 'permission-denied'],
    [fn('invalid-argument'), 'invalid-argument'],
    [fn('resource-exhausted'), 'rate-limited'],
    [fn('unavailable'), 'unavailable'],
    [fn('deadline-exceeded'), 'timeout'],
    // La rete che manca: l'SDK delle Functions la segnala così.
    [fn('internal', 'internal'), 'network'],
    // Un errore vero del server.
    [fn('internal', 'INTERNAL'), 'generic'],
    [{ code: 'auth/network-request-failed' }, 'network'],
    [{ code: 'auth/too-many-requests' }, 'rate-limited'],
    [{ code: 'auth/qualcosa' }, 'generic'],
    [new TypeError('Network request failed'), 'network'],
    [Object.assign(new Error('Aborted'), { name: 'AbortError' }), 'timeout'],
    [new Error('boh'), 'generic'],
    [null, 'generic'],
    ['testo', 'generic'],
  ])('%j -> %s', (input, key) => {
    expect(toApiError(input).key).toBe(key);
  });

  it('conserva codice e messaggio del server: gli aiuti del sito continuano a funzionare', () => {
    const unverified = toApiError(fn('permission-denied', 'email-not-verified'));
    expect(isEmailNotVerifiedError(unverified)).toBe(true);
    expect(isRecentLoginRequiredError(toApiError(fn('failed-precondition', 'recent-login-required')))).toBe(true);
    expect(authErrorKey(toApiError({ code: 'auth/network-request-failed' }))).toBe('network');
  });

  it('non rimpacchetta un ApiError', () => {
    const error = new ApiError('network');
    expect(toApiError(error)).toBe(error);
  });

  it('dà la chiave di messaggio completa', () => {
    expect(errorMessageKey(fn('unavailable'))).toBe('app.core.errors.unavailable');
  });

  it.each(APP_LANGUAGES)('ogni chiave d’errore ha il suo testo in %s', (language) => {
    const texts = (appCatalogs.core[language] as { errors: Record<string, string> }).errors;
    expect(Object.keys(texts).sort()).toEqual([...API_ERROR_KEYS].sort());
  });
});
