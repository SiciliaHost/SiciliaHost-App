// Le rotte che l'area Esplora apre. `bookingHref` e `messageHostHref` sono i contratti con le aree
// Prenotazione e Account: non cambiarli da soli.
import type { SearchQuery, Stay } from './params';

type Pairs = [string, string | number | undefined][];

function withQuery(path: string, pairs: Pairs): string {
  const query = pairs
    .filter(([, value]) => value !== undefined && value !== '' && value !== 0)
    .map(([key, value]) => `${key}=${encodeURIComponent(String(value))}`)
    .join('&');
  return query ? `${path}?${query}` : path;
}

// Le date vanno in coppia: un arrivo senza partenza non è ancora un soggiorno.
function stayPairs({ checkIn, checkOut, guests }: Stay): Pairs {
  const complete = !!checkIn && !!checkOut;
  return [
    ['checkIn', complete ? checkIn : undefined],
    ['checkOut', complete ? checkOut : undefined],
    ['guests', guests],
  ];
}

export function bookingHref(id: string, stay: Stay): string {
  return withQuery(`/prenota/${encodeURIComponent(id)}`, stayPairs(stay));
}

export function messageHostHref(id: string): string {
  return withQuery('/messaggi/nuovo', [['casa', id]]);
}

export function searchHref(query: SearchQuery): string {
  return withQuery('/search', [
    ['zone', query.zone],
    ['checkIn', query.checkIn],
    ['checkOut', query.checkOut],
    ['guests', query.guests],
  ]);
}

export function casaHref(id: string, stay: Stay = {}): string {
  return withQuery(`/casa/${encodeURIComponent(id)}`, stayPairs(stay));
}

export function zonaHref(slug: string): string {
  return `/zona/${encodeURIComponent(slug)}`;
}

/** La pagina della casa sul sito, per «Condividi». */
export function siteHouseUrl(id: string, language: string): string {
  return `https://siciliahost.com/${language}/property/${encodeURIComponent(id)}`;
}
