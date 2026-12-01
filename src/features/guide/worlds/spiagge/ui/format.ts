// Funzioni pure per mostrare fonti e link. Niente Intl (sul telefono manca in parte) e niente `URL`
// (in React Native non ha tutti i getter).
import type { OfficialLink, SourceRef, TransitOption } from '../sources';

/** «2026-12-01» -> «01/12/2026». Una stringa che non è una data resta com'è. */
export function formatIsoDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : iso;
}

/** «https://www.riservazingaro.it/gli-itinerari/» -> «riservazingaro.it». */
export function hostOf(url: string): string {
  const match = /^https?:\/\/(?:www\.)?([^/?#]+)/i.exec(url);
  return match ? match[1] : url;
}

/** Link senza doppioni (stesso indirizzo), nell'ordine in cui arrivano. */
export function uniqueLinks(links: readonly OfficialLink[]): OfficialLink[] {
  const seen = new Set<string>();
  return links.filter((link) => (seen.has(link.url) ? false : (seen.add(link.url), true)));
}

/** Fonti senza doppioni: prima le ufficiali, poi il resto; per ciascun indirizzo la data più recente. */
export function uniqueSources(sources: readonly SourceRef[]): SourceRef[] {
  const byUrl = new Map<string, SourceRef>();
  for (const source of sources) {
    const known = byUrl.get(source.url);
    if (!known || known.verifiedAt < source.verifiedAt) byUrl.set(source.url, source);
  }
  const rank = { official: 0, reference: 1, aggregator: 2 } as const;
  return [...byUrl.values()].sort((a, b) => rank[a.kind] - rank[b.kind] || a.url.localeCompare(b.url));
}

/** Una fonte per sito (la prima: le ufficiali vengono prima), per un elenco che non ripete lo stesso nome. */
export function oneSourcePerHost(sources: readonly SourceRef[]): SourceRef[] {
  const seen = new Set<string>();
  return sources.filter((source) => {
    const host = hostOf(source.url);
    if (seen.has(host)) return false;
    seen.add(host);
    return true;
  });
}

/** Link per controllare i mezzi, senza quelli già mostrati dentro le opzioni di trasporto. */
export function extraLinks(links: readonly OfficialLink[], transit: readonly TransitOption[]): OfficialLink[] {
  const shown = new Set(transit.map((option) => option.check.url));
  return uniqueLinks(links).filter((link) => !shown.has(link.url));
}

/** Data più recente tra le fonti di una scheda (per «dati controllati il …»). */
export function latestVerified(sources: readonly SourceRef[]): string {
  return sources.reduce((latest, source) => (source.verifiedAt > latest ? source.verifiedAt : latest), '');
}
