// File copiato dal sito (SiciliaHost, ref 5d265c80c123b154929700e92fc90c6b93549b29): site/src/lib/mapsUrl.ts
// NON modificare a mano: si rigenera con `npm run sync:site`.
export function mapsUrl(event: { coordinates?: { lat: number; lng: number }; address: string }): string {
  const query = event.coordinates ? `${event.coordinates.lat},${event.coordinates.lng}` : event.address;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
