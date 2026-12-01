// La casa da prenotare e le sue notti occupate. Se manca solo il calendario si va avanti: le
// date le ricontrolla comunque il server quando si invia.
import { useCallback, useEffect, useState } from 'react';

import { getPropertyAvailability, getPropertyDetail } from '@/api';
import type { BlockedNights, PropertyDetail } from '@/site/api';

export type BookingPropertyState =
  | { status: 'loading' }
  | { status: 'notFound' }
  | { status: 'error'; error: unknown }
  | { status: 'ready'; property: PropertyDetail; blocked: BlockedNights[]; availabilityFailed: boolean };

export function useBookingProperty(id: string) {
  const [attempt, setAttempt] = useState(0);
  const request = `${id}#${attempt}`;
  // L'esito porta con sé la richiesta a cui risponde: cambiando casa si torna in caricamento.
  const [loaded, setLoaded] = useState<{ request: string; state: BookingPropertyState } | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    const availability = getPropertyAvailability(id).then(
      (blocked) => ({ blocked, availabilityFailed: false }),
      () => ({ blocked: [] as BlockedNights[], availabilityFailed: true })
    );
    Promise.all([getPropertyDetail(id), availability]).then(
      ([property, nights]) => {
        if (active) setLoaded({ request, state: property ? { status: 'ready', property, ...nights } : { status: 'notFound' } });
      },
      (error: unknown) => {
        if (active) setLoaded({ request, state: { status: 'error', error } });
      }
    );
    return () => {
      active = false;
    };
  }, [id, request]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  const reloadAvailability = useCallback(() => {
    if (!id) return;
    getPropertyAvailability(id).then(
      (blocked) =>
        setLoaded((current) =>
          current?.request === request && current.state.status === 'ready'
            ? { request, state: { ...current.state, blocked, availabilityFailed: false } }
            : current
        ),
      // Resta il calendario di prima, con il suo avviso se c'era già.
      () => undefined
    );
  }, [id, request]);

  const state: BookingPropertyState = !id
    ? { status: 'notFound' }
    : loaded?.request === request
      ? loaded.state
      : { status: 'loading' };

  return { state, retry, reloadAvailability };
}
