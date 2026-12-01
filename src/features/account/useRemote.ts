// Una lettura legata all'utente: si (ri)carica al focus della schermata e, se richiesto, a
// intervalli. `key` = di chi sono i dati (uid); null = non si chiama niente. Un aggiornamento
// fallito non cancella ciò che è già a schermo.
import { useCallback, useEffect, useRef, useState } from 'react';

import { usePolling } from './usePolling';

interface Snapshot<T> {
  key: string | null;
  data?: T;
  error?: unknown;
}

export interface Remote<T> {
  data: T | undefined;
  error: unknown;
  loading: boolean;
  reload(): Promise<void>;
}

export function useRemote<T>(load: () => Promise<T>, key: string | null, pollMs = 0): Remote<T> {
  const [snapshot, setSnapshot] = useState<Snapshot<T>>({ key: null });
  const loadRef = useRef(load);
  const keyRef = useRef(key);
  const issued = useRef(0);
  const applied = useRef(0);
  useEffect(() => {
    loadRef.current = load;
    keyRef.current = key;
  });

  const run = useCallback(async () => {
    const requested = keyRef.current;
    if (requested === null) return;
    const order = ++issued.current;
    // Una risposta vecchia, o per un altro utente, non sovrascrive niente.
    const stale = () => keyRef.current !== requested || order < applied.current;
    try {
      const data = await loadRef.current();
      if (stale()) return;
      applied.current = order;
      setSnapshot({ key: requested, data });
    } catch (error) {
      if (stale()) return;
      applied.current = order;
      setSnapshot((previous) =>
        previous.key === requested && previous.data !== undefined ? { ...previous, error } : { key: requested, error }
      );
    }
  }, []);

  usePolling(run, pollMs, key !== null, key ?? '');

  const reload = useCallback(() => {
    setSnapshot((previous) => (previous.data === undefined ? { key: null } : previous));
    return run();
  }, [run]);

  const current = key !== null && snapshot.key === key ? snapshot : undefined;
  return { data: current?.data, error: current?.error, loading: key !== null && !current, reload };
}
