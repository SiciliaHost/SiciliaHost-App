// Da dove si parte. La posizione si chiede solo quando l'utente apre la funzione e solo dopo
// averne spiegato il motivo; se già concessa si procede senza altre domande. Le alternative
// (centro, casa, punto sulla mappa) funzionano anche con il permesso negato.
// La posizione resta in memoria (stato di questo hook): non si salva e non si scrive nei log.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Linking } from 'react-native';

import { PALERMO_CENTER } from '@/features/guide/geo';

import { askPermission, LocationError, readPermission, readPosition, type LocationFailure } from './location';
import { roundPoint } from './logic';
import type { LatLng, Origin } from './types';

/** Quattro Canti: il «centro» di Palermo (lo stesso punto della Guida), arrotondato come ogni partenza. */
export const CENTER_POINT: LatLng = roundPoint(PALERMO_CENTER.coordinates);

export type OriginState =
  | { status: 'checking' }
  /** Permesso mai chiesto: la schermata spiega e offre «Usa la mia posizione». */
  | { status: 'explain' }
  | { status: 'locating' }
  | { status: 'ready'; origin: Origin }
  /** `blocked`: il sistema non chiederà più, si va nelle Impostazioni. */
  | { status: 'denied'; blocked: boolean }
  | { status: 'failed'; reason: LocationFailure };

export function useOrigin() {
  const [state, setState] = useState<OriginState>({ status: 'checking' });
  const alive = useRef(true);

  const update = useCallback((next: OriginState) => {
    if (alive.current) setState(next);
  }, []);

  const locate = useCallback(async () => {
    update({ status: 'locating' });
    try {
      update({ status: 'ready', origin: { kind: 'gps', point: await readPosition() } });
    } catch (error) {
      update({ status: 'failed', reason: error instanceof LocationError ? error.reason : 'unavailable' });
    }
  }, [update]);

  const decide = useCallback(
    async (permission: Awaited<ReturnType<typeof readPermission>>) => {
      if (!alive.current) return;
      if (permission === 'granted') await locate();
      else if (permission === 'undetermined') update({ status: 'explain' });
      else update({ status: 'denied', blocked: permission === 'blocked' });
    },
    [locate, update]
  );

  useEffect(() => {
    alive.current = true;
    void readPermission().then(decide);
    return () => {
      alive.current = false;
    };
  }, [decide]);

  /** «Usa la mia posizione»: qui, e solo qui, compare la richiesta del sistema. */
  const allow = useCallback(async () => {
    update({ status: 'locating' });
    await decide(await askPermission());
  }, [decide, update]);

  /** Dopo un errore o dalle Impostazioni: si rilegge il permesso e si riprova. */
  const retry = useCallback(async () => {
    update({ status: 'checking' });
    await decide(await readPermission());
  }, [decide, update]);

  const choose = useCallback((kind: Exclude<Origin['kind'], 'gps'>, point: LatLng) => {
    update({ status: 'ready', origin: { kind, point: roundPoint(point) } });
  }, [update]);

  const openSettings = useCallback(() => void Linking.openSettings().catch(() => undefined), []);

  return { state, allow, retry, choose, openSettings };
}
