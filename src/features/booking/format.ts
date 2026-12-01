// Testi e numeri dell'area B: traduttore tipizzato, prezzi in euro e date.
import type { ReactNode } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useFormatter, useTranslations } from 'use-intl';

import { useLanguage } from '@/i18n';
import { formatStayDate } from '@/site/stay';

type Values = Record<string, string | number>;

export type Translate = ((key: string, values?: Values) => string) & {
  rich: (key: string, values: Record<string, string | number | ((chunks: ReactNode) => ReactNode)>) => ReactNode;
};

/** I tipi di use-intl non conoscono le chiavi dei cataloghi: si tipizza qui, una volta. */
export const useT = (namespace?: string) => useTranslations(namespace as never) as unknown as Translate;

/** Su iOS le live region non esistono: un cambiamento importante si annuncia a voce. */
export function announce(text: string): void {
  if (text) AccessibilityInfo.announceForAccessibility(text);
}

export function useMoney(): (amount: number) => string {
  const format = useFormatter();
  return (amount) => format.number(amount, { style: 'currency', currency: 'EUR' });
}

/** Un giorno di soggiorno («5 mar 2027»): in UTC, non scivola col fuso del telefono. */
export function useStayDay(): (iso: string) => string {
  const { language } = useLanguage();
  return (iso) => formatStayDate(iso, language);
}

/** Il giorno per esteso, per i lettori di schermo. */
export function useLongDay(): (iso: string) => string {
  const format = useFormatter();
  return (iso) =>
    format.dateTime(new Date(`${iso}T00:00:00Z`), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}
