// File copiato dal sito (SiciliaHost, ref 5d265c80c123b154929700e92fc90c6b93549b29): site/src/lib/localizedText.ts
// NON modificare a mano: si rigenera con `npm run sync:site`.
// site/src/lib/localizedText.ts
import { MultilingualText } from './types';

// locale is typed as keyof MultilingualText (not bare string) so an untrusted value can't
// index onto Object.prototype members (e.g. 'constructor', '__proto__'), which would otherwise
// pass the `value || text.it` fallback since those are truthy non-string values.
export function localizedText(text: MultilingualText, locale: keyof MultilingualText): string {
  const value = text[locale];
  return value || text.it;
}
