import { useLanguage } from '@/i18n';

import type { GuideText } from './model';

/** Il testo nella lingua scelta; se manca, l'italiano. */
export const pickText = (text: GuideText, language: keyof GuideText): string => text[language] || text.it;

/** `const l = useGuideText(); l(place.price)` */
export function useGuideText() {
  const { language } = useLanguage();
  return (text: GuideText) => pickText(text, language);
}
