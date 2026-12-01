// Il caricamento delle schermate dell'area D: caricamento, errore o dati, «riprova» e
// «tira per aggiornare». Un risultato arrivato tardi (altra chiave, schermata chiusa) si butta.
// I dati restano solo in memoria.
import { useCallback, useEffect, useRef, useState } from 'react';

export type AsyncState<T> = { status: 'loading' } | { status: 'error'; error: unknown } | { status: 'ready'; data: T };

export interface Async<T> {
  state: AsyncState<T>;
  /** Ricomincia da capo (mostra il caricamento). */
  reload(): void;
  /** Ricarica tenendo a schermo i dati che ci sono. */
  refresh(): Promise<void>;
  refreshing: boolean;
  /** L'ultimo aggiornamento fallito: i dati a schermo sono quelli di prima. */
  refreshError: unknown;
}

const LOADING = { status: 'loading' } as const;

export function useAsync<T>(load: () => Promise<T>, key: string): Async<T> {
  const [attempt, setAttempt] = useState(0);
  const token = `${attempt}:${key}`;
  // Il risultato ricorda per quale richiesta è: se non è quella di adesso, si sta caricando.
  const [result, setResult] = useState<{ token: string; state: AsyncState<T> } | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState<unknown>(null);

  const loader = useRef(load);
  const current = useRef(token);
  useEffect(() => {
    loader.current = load;
  });

  useEffect(() => {
    current.current = token;
    let cancelled = false;
    Promise.resolve()
      .then(() => loader.current())
      .then(
        (data) => {
          if (!cancelled) setResult({ token, state: { status: 'ready', data } });
        },
        (error: unknown) => {
          if (!cancelled) setResult({ token, state: { status: 'error', error } });
        }
      );
    return () => {
      cancelled = true;
      current.current = '';
    };
  }, [token]);

  const reload = useCallback(() => {
    setRefreshError(null);
    setAttempt((value) => value + 1);
  }, []);

  const refresh = useCallback(async () => {
    const asked = current.current;
    setRefreshing(true);
    setRefreshError(null);
    try {
      const data = await loader.current();
      if (current.current === asked) setResult({ token: asked, state: { status: 'ready', data } });
    } catch (error) {
      if (current.current === asked) setRefreshError(error);
    } finally {
      setRefreshing(false);
    }
  }, []);

  return {
    state: result && result.token === token ? result.state : LOADING,
    reload,
    refresh,
    refreshing,
    refreshError,
  };
}
