// File copiato dal sito (SiciliaHost, ref 5d265c80c123b154929700e92fc90c6b93549b29): site/src/lib/searchQuery.ts
// NON modificare a mano: si rigenera con `npm run sync:site`.
// site/src/lib/searchQuery.ts
export interface SearchQueryInput {
  zone?: string;
  checkIn?: string;
  checkOut?: string;
  guests?: string;
}

export function buildSearchQuery(input: SearchQueryInput): string {
  const params = new URLSearchParams();
  if (input.zone) params.set('zone', input.zone);
  if (input.checkIn) params.set('checkIn', input.checkIn);
  if (input.checkOut) params.set('checkOut', input.checkOut);
  if (input.guests) params.set('guests', input.guests);
  return params.toString();
}

// The guest count from the URL: a positive integer up to 50, anything else is "not set".
export function parseGuests(raw: string | undefined): number | undefined {
  if (!raw || !/^\d+$/.test(raw)) return undefined;
  const guests = Number(raw);
  return guests >= 1 && guests <= 50 ? guests : undefined;
}
