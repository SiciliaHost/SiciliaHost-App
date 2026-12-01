// Carica / riprova. Ogni richiesta ha una chiave: ciò che arriva per una chiave superata (o dopo
// lo smontaggio) si scarta, e sotto una chiave nuova non restano i dati di prima.
import { useCallback, useEffect, useRef, useState } from 'react';

export type Load<T> = { status: 'loading' } | { status: 'ready'; data: T } | { status: 'error'; error: unknown };

export type Loaded<T> = Load<T> & { retry: () => void };

const LOADING = { status: 'loading' } as const;

export function useLoad<T>(key: string, loader: () => Promise<T>): Loaded<T> {
  const [attempt, setAttempt] = useState(0);
  const requestKey = `${key}#${attempt}`;
  const [result, setResult] = useState<{ key: string; load: Load<T> } | null>(null);
  const latestLoader = useRef(loader);

  useEffect(() => {
    latestLoader.current = loader;
  });

  useEffect(() => {
    let current = true;
    latestLoader.current().then(
      (data) => {
        if (current) setResult({ key: requestKey, load: { status: 'ready', data } });
      },
      (error: unknown) => {
        if (current) setResult({ key: requestKey, load: { status: 'error', error } });
      }
    );
    return () => {
      current = false;
    };
  }, [requestKey]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...(result?.key === requestKey ? result.load : LOADING), retry };
}
