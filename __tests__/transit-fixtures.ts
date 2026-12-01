// Dati finti per i test della «prossima partenza»: nessuna chiamata di rete, nessun dato vero.
import type { DeparturesResponse } from '@/features/transit/types';

// 1 dicembre 2026, 14:00 a Roma (CET = UTC+1).
export const NOW = Date.UTC(2026, 11, 1, 13, 0, 0);
export const minutes = (n: number) => NOW + n * 60_000;
export const clock = (epochMs: number) => {
  const date = new Date(epochMs + 3_600_000);
  return `${String(date.getUTCHours()).padStart(2, '0')}:${String(date.getUTCMinutes()).padStart(2, '0')}`;
};
const departure = (n: number, trip: string) => ({ time: clock(minutes(n)), epochMs: minutes(n), tripId: trip });

export const DESTINATION = { name: 'Teatro Massimo', lat: 38.1203, lng: 13.3573 };

/** Raw come arriva dalla callable (colore del GTFS senza «#»). */
export const rawResponse = (): unknown => ({
  feed: { version: 'amat-2026-11-20', validFrom: '2026-11-20', validTo: '2027-06-30', expired: false, publishedAt: '2026-11-20', stale: false },
  options: [
    {
      // Tram: la prima corsa parte troppo presto per arrivarci a piedi (6 min di cammino).
      stop: { id: 'S2', name: 'Via Libertà', lat: 38.1301, lng: 13.3512, walkMeters: 480 },
      route: { id: 'T1', shortName: '1', longName: 'Roccella - Notarbartolo', type: 'tram', color: 'E2001A' },
      headsign: 'Notarbartolo',
      departures: [departure(12, 'tram-b'), departure(2, 'tram-a'), departure(40, 'tram-c')],
      toStop: { id: 'S9', name: 'Politeama', lat: 38.1285, lng: 13.3569, walkMeters: 350, arrival: clock(minutes(20)) },
      path: [[38.1301, 13.3512], [38.1294, 13.3541], [38.1285, 13.3569]],
    },
    {
      stop: { id: 'S1', name: 'Piazza Ruggero Settimo', lat: 38.1218, lng: 13.3578, walkMeters: 320 },
      route: { id: 'B101', shortName: '101', longName: 'Stazione - Mondello', type: 'bus', color: '#FFD200' },
      headsign: 'Mondello',
      departures: [departure(17, 'bus-b'), departure(5, 'bus-a'), departure(-3, 'bus-passed')],
      toStop: { id: 'S8', name: 'Teatro Massimo', lat: 38.1205, lng: 13.3575, walkMeters: 60, arrival: clock(minutes(9)) },
      path: [[38.1218, 13.3578], [38.1211, 13.3576], [38.1205, 13.3575]],
    },
    { stop: { id: 'broken' }, route: {} },
    null,
  ],
  attribution: 'AMAT Palermo / Comune di Palermo',
});
export const parsedResponse = (): DeparturesResponse => require('@/features/transit/parse').parseDeparturesResponse(rawResponse());
