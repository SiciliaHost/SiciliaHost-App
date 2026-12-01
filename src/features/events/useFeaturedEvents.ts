// Gli eventi «in primo piano» per chi non ha già l'elenco (la home): un caricamento, poi la
// scelta di `featuredEvents`. I dati restano solo in memoria.
import { useMemo } from 'react';

import { listEvents } from '@/api';
import type { PublicEvent } from '@/site/api';

import { FEATURED_DEFAULTS, featuredEvents, type FeaturedEntry, type FeaturedOptions } from './list/featured';
import { useAsync } from './useAsync';

export type FeaturedEventsState =
  | { status: 'loading'; events: PublicEvent[]; entries: FeaturedEntry[] }
  | { status: 'error'; error: unknown; events: PublicEvent[]; entries: FeaturedEntry[] }
  | { status: 'ready'; events: PublicEvent[]; entries: FeaturedEntry[] };

export type UseFeaturedEvents = FeaturedEventsState & {
  /** L'ora del caricamento: «oggi» e «domani» si decidono su questa. */
  nowMs: number;
  /** Riprova dopo un errore (mostra di nuovo il caricamento). */
  retry: () => void;
};

const NONE: PublicEvent[] = [];
const NO_ENTRIES: FeaturedEntry[] = [];

async function loadAll() {
  return { events: await listEvents(), loadedAt: Date.now() };
}

/**
 * Carica gli eventi e restituisce quelli in primo piano: `events` (da passare a
 * `FeaturedEventsRail`) e `entries` (con il giorno per cui sono scelti). Finché carica o se il
 * caricamento fallisce `events` è vuoto.
 */
export function useFeaturedEvents(options: FeaturedOptions = FEATURED_DEFAULTS): UseFeaturedEvents {
  const data = useAsync(loadAll, 'featured-events');
  const { min, max, horizonDays } = options;
  const loaded = data.state.status === 'ready' ? data.state.data : null;
  const entries = useMemo(
    () => (loaded ? featuredEvents(loaded.events, loaded.loadedAt, { min, max, horizonDays }) : NO_ENTRIES),
    [loaded, min, max, horizonDays]
  );
  const events = useMemo(() => (entries.length > 0 ? entries.map((entry) => entry.event) : NONE), [entries]);
  const nowMs = loaded?.loadedAt ?? 0;

  if (data.state.status === 'error') return { status: 'error', error: data.state.error, events, entries, nowMs, retry: data.reload };
  return { status: data.state.status, events, entries, nowMs, retry: data.reload };
}
