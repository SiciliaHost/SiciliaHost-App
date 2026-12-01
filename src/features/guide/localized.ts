import { useLanguage } from '@/i18n';

import type { GuideText } from './model';

/** Il testo nella lingua scelta; se manca, l'italiano. */
export const pickText = (text: GuideText, language: keyof GuideText): string => text[language] || text.it;

/** `const l = useGuideText(); l(place.price)` */
export function useGuideText() {
  const { language } = useLanguage();
  return (text: GuideText) => pickText(text, language);
}

/** Scorciatoia per scrivere un testo dei dati in quattro lingue: `gt('it', 'en', 'fr', 'pl')`. */
export const gt = (it: string, en: string, fr: string, pl: string): GuideText => ({ it, en, fr, pl });
