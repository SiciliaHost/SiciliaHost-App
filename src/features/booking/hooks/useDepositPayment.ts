// Le istruzioni per la caparra. Il token del link è la chiave (niente account): resta in
// memoria, non si salva e non si scrive nei log.
import { useCallback, useEffect, useRef, useState } from 'react';

import { getDepositPayment, toApiError } from '@/api';
import type { DepositPaymentData } from '@/site/firebaseTypes';

export type DepositState =
  | { status: 'loading' }
  | { status: 'invalid' }
  | { status: 'error'; error: unknown }
  | { status: 'ready'; data: DepositPaymentData; refreshing: boolean; refreshFailed: boolean };

const failureState = (error: unknown): DepositState =>
  toApiError(error).key === 'not-found' ? { status: 'invalid' } : { status: 'error', error };

const readyState = (data: DepositPaymentData): DepositState => ({ status: 'ready', data, refreshing: false, refreshFailed: false });

export function useDepositPayment(bookingId: string, token: string) {
  const [attempt, setAttempt] = useState(0);
  const valid = !!bookingId && !!token;
  const request = `${bookingId}|${token}#${attempt}`;
  const [loaded, setLoaded] = useState<{ request: string; state: DepositState } | null>(null);
  const refreshingRequest = useRef<string | null>(null);

  useEffect(() => {
    if (!valid) return;
    let active = true;
    getDepositPayment(bookingId, token).then(
      (data) => {
        if (active) setLoaded({ request, state: readyState(data) });
      },
      (error: unknown) => {
        if (active) setLoaded({ request, state: failureState(error) });
      }
    );
    return () => {
      active = false;
    };
  }, [bookingId, token, valid, request]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  /** Rilegge lo stato (l'host può aver segnato la caparra) senza svuotare la schermata. */
  const refresh = useCallback(() => {
    if (!valid || refreshingRequest.current === request) return;
    refreshingRequest.current = request;
    const update = (change: (state: DepositState) => DepositState) =>
      setLoaded((current) => (current?.request === request ? { request, state: change(current.state) } : current));
    update((state) => (state.status === 'ready' ? { ...state, refreshing: true } : state));
    getDepositPayment(bookingId, token)
      .then(
        (data) => update(() => readyState(data)),
        (error: unknown) =>
          update((state) => {
            if (toApiError(error).key === 'not-found') return { status: 'invalid' };
            return state.status === 'ready' ? { ...state, refreshing: false, refreshFailed: true } : failureState(error);
          })
      )
      .finally(() => {
        refreshingRequest.current = null;
      });
  }, [bookingId, token, valid, request]);

  const state: DepositState = !valid
    ? { status: 'invalid' }
    : loaded?.request === request
      ? loaded.state
      : { status: 'loading' };

  return { state, retry, refresh };
}
