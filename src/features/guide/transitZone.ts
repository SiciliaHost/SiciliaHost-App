// Dove ha senso «Bus e tram» (prossime partenze AMAT): la città di Palermo e i dintorni serviti, come
// Mondello, Sferracavallo e Monreale. Lontano (Cefalù, Erice, Segesta, Bagheria, l'aeroporto stesso
// come luogo di una scheda) il pulsante non si mostra: lì basta il link «mezzi pubblici» delle Mappe.
// Un riquadro semplice e prudente, non il confine del servizio: se la meta è fuori dal servizio la
// funzione delle partenze lo dice da sé (`invalid-argument`) e ripiega su Mappe.
import type { LatLng } from './model';

export const AMAT_AREA = { south: 38.03, north: 38.22, west: 13.22, east: 13.45 } as const;

export function isInAmatArea({ lat, lng }: LatLng): boolean {
  return Number.isFinite(lat) && Number.isFinite(lng) && lat >= AMAT_AREA.south && lat <= AMAT_AREA.north && lng >= AMAT_AREA.west && lng <= AMAT_AREA.east;
}

/**
 * L'aeroporto Falcone-Borsellino (Punta Raisi), per la meta del pulsante nel mondo `aeroporto`.
 * Il terminal passeggeri (fermata «Aeroporto» delle navette, la stazione è a ~500 m), non il punto di
 * riferimento ICAO sulla pista: da lì nessuna fermata è raggiungibile a piedi e la funzione delle partenze
 * non trova percorsi. Serve solo come meta, non per stimare tempi o prezzi.
 */
export const AIRPORT_PMO: LatLng = { lat: 38.1861, lng: 13.1042 };

/** Palermo Centrale, piazza Giulio Cesare (OpenStreetMap, relation 1223249). */
export const PALERMO_CENTRALE: LatLng = { lat: 38.1097, lng: 13.3671 };
