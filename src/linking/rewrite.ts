// Link del sito -> rotte dell'app. Funzione pura, non lancia mai: ciò che non riconosce resta
// com'è (e se non è una rotta si vede la pagina «non trovata»).
const SITE_HOSTS = ['siciliahost.com', 'www.siciliahost.com'];
const LOCALE = /^(it|en|fr|pl)$/;

function routeFor([section, first, second]: string[]): string | null {
  if (section === undefined) return '/';
  if (section === 'property' && first) return `/casa/${first}`;
  if (section === 'eventi') return first ? `/eventi/${first}` : '/eventi';
  if (section === 'pagamento' && first && !second) return `/pagamento/${first}`;
  if (section === 'case-vacanza' && first && !second) return `/zona/${first}`;
  return null;
}

export function rewriteSitePath(input: string): string {
  let rest = input;
  const url = /^([a-z][a-z0-9+.-]*):\/\/([^/?#]*)(.*)$/i.exec(input);
  if (url) {
    const [, scheme, authority, tail] = url;
    if (/^https?$/i.test(scheme)) {
      if (!SITE_HOSTS.includes(authority.toLowerCase())) return input;
      rest = tail || '/';
    } else if (scheme.toLowerCase() === 'siciliahost') {
      rest = `/${authority}${tail}`;
    } else {
      return input;
    }
  }
  const [, path, query = ''] = /^([^?#]*)(\?[^#]*)?/.exec(rest) ?? ['', rest];
  const segments = path.split('/').filter(Boolean);

  if (segments[0] === 'guest' && segments.length === 2) return `/guest/${segments[1]}${query}`;
  if (!LOCALE.test(segments[0] ?? '')) return input;
  const route = routeFor(segments.slice(1));
  return route === null ? input : `${route}${query}`;
}
