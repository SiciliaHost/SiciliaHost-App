// File copiato dal sito (SiciliaHost, ref 7bdfba1f7e0a926d9aef31ce81ba07feb85aa751): site/src/lib/mapsUrl.ts
// NON modificare a mano: si rigenera con `npm run sync:site`.
export function mapsUrl(event: { coordinates?: { lat: number; lng: number }; address: string }): string {
  const query = event.coordinates ? `${event.coordinates.lat},${event.coordinates.lng}` : event.address;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
