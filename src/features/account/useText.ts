// Testi per chiave completa (catalogo del sito, app.core, app.account): i tipi di use-intl non
// conoscono le chiavi, quindi si tipizza qui, una volta.
import { useCallback } from 'react';
import { useFormatter, useTranslations } from 'use-intl';

import type { ProfileText } from './profileMenu';
import { isoToDate } from './dates';

export function useText(): ProfileText {
  const t = useTranslations() as unknown as ProfileText;
  return useCallback((key, values) => t(key, values), [t]);
}

/** Date e ore nella lingua dell'app. Niente formatRange: sul telefono manca (CLAUDE.md). */
export function useDates() {
  const format = useFormatter();
  const day = (iso: string) => format.dateTime(isoToDate(iso), { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  const shortDay = (iso: string) => format.dateTime(isoToDate(iso), { day: 'numeric', month: 'short', timeZone: 'UTC' });
  return {
    day,
    shortDay,
    // Opzioni esplicite: dateStyle non è verificato su Hermes.
    longDay: (iso: string) => format.dateTime(isoToDate(iso), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }),
    range: (from: string, to: string) => `${shortDay(from)} – ${day(to)}`,
    // Un istante (epoch ms), nel fuso di Roma impostato dal provider.
    time: (ms: number) => format.dateTime(new Date(ms), { hour: '2-digit', minute: '2-digit' }),
    instantDay: (ms: number) => format.dateTime(new Date(ms), { day: 'numeric', month: 'short' }),
    money: (amount: number) => format.number(amount, { style: 'currency', currency: 'EUR' }),
  };
}
