// Carica le partenze per una coppia partenza/destinazione. Ricarica da sola con prudenza (il
// backend ha un limite di richieste): non più di una volta al minuto, e solo se serve.
import { useCallback, useEffect, useRef, useState } from 'react';

import { fetchNearbyDepartures } from './api';
import type { DeparturesResponse, LatLng } from './types';

export const MIN_REFETCH_MS = 60_000;

export type DeparturesState =
  | { status: 'loading' }
  | { status: 'ready'; data: DeparturesResponse; fetchedAt: number }
  | { status: 'error'; error: unknown };

type Stored = Exclude<DeparturesState, { status: 'loading' }> & { key: string };

export function useDepartures(from: LatLng, to: LatLng) {
  const { lat: fromLat, lng: fromLng } = from;
  const { lat: toLat, lng: toLng } = to;
  const key = `${fromLat},${fromLng}>${toLat},${toLng}`;
  // Il risultato ricorda per quale coppia è: cambiando partenza o meta si torna a «carica».
  const [stored, setStored] = useState<Stored | null>(null);
  const [attempt, setAttempt] = useState(0);
  const lastFetch = useRef(0);

  useEffect(() => {
    let cancelled = false;
    lastFetch.current = Date.now();
    Promise.resolve()
      .then(() => fetchNearbyDepartures({ lat: fromLat, lng: fromLng }, { lat: toLat, lng: toLng }))
      .then(
        (data) => {
          if (!cancelled) setStored({ status: 'ready', data, fetchedAt: Date.now(), key });
        },
        (error: unknown) => {
          if (!cancelled) setStored({ status: 'error', error, key });
        }
      );
    return () => {
      cancelled = true;
    };
  }, [fromLat, fromLng, toLat, toLng, key, attempt]);

  /** «Riprova»: l'utente l'ha chiesto, parte subito e si mostra il caricamento. */
  const retry = useCallback(() => {
    setStored(null);
    setAttempt((value) => value + 1);
  }, []);

  /** Aggiornamento automatico (di nascosto, senza cancellare ciò che si vede): al più uno al minuto. */
  const refreshIfStale = useCallback(() => {
    if (Date.now() - lastFetch.current >= MIN_REFETCH_MS) setAttempt((value) => value + 1);
  }, []);

  const state: DeparturesState = stored && stored.key === key ? stored : { status: 'loading' };
  return { state, retry, refreshIfStale };
}
