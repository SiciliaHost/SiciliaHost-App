// Proiezione piana in metri, valida sul riquadro della mappa pedonale (una ventina di chilometri):
// lunghezze, euristica di A* e distanze dal percorso usano tutte questa, e restano coerenti.
export const AREA = { south: 38.05, west: 13.26, north: 38.23, east: 13.42 } as const;

const M_PER_DEG_LAT = 110_990;
const M_PER_DEG_LNG = 111_320 * Math.cos((((AREA.south + AREA.north) / 2) * Math.PI) / 180) * 1.0017;

export const toX = (lng: number): number => (lng - AREA.west) * M_PER_DEG_LNG;
export const toY = (lat: number): number => (lat - AREA.south) * M_PER_DEG_LAT;

export const metersBetween = (a: { lat: number; lng: number }, b: { lat: number; lng: number }): number =>
  Math.hypot(toX(a.lng) - toX(b.lng), toY(a.lat) - toY(b.lat));

/** Il punto di un segmento più vicino a (px, py): frazione lungo il segmento e distanza. */
export function projectOnSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): { t: number; d: number } {
  const dx = bx - ax;
  const dy = by - ay;
  const squared = dx * dx + dy * dy;
  const t = squared === 0 ? 0 : Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / squared));
  return { t, d: Math.hypot(px - ax - t * dx, py - ay - t * dy) };
}
