// Quanto costa la navetta SiciliaHost da/per l'aeroporto di Palermo, a un dato orario. Le regole e le
// tariffe sono quelle del sito (`@/site/shuttle`, sincronizzato): Palermo 40 €, 50 € di notte
// (dalle 22:00 alle 06:00) e nei festivi. Qui si risponde alla domanda «a che ora atterri?».
import { isShuttleNight, SHUTTLE_PRICE_PALERMO, SHUTTLE_PRICE_PALERMO_PEAK } from '@/site/shuttle';

const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** Accetta «9:30» e «09:30»; null se non è un orario. */
export function normalizeTime(raw: string): string | null {
  const trimmed = raw.trim().replace('.', ':');
  const padded = /^\d:\d{2}$/.test(trimmed) ? `0${trimmed}` : trimmed;
  return TIME.test(padded) ? padded : null;
}

export interface ShuttleQuote {
  price: number;
  /** Tariffa maggiorata: notte o festivo. */
  peak: boolean;
  reason: 'standard' | 'night' | 'holiday';
}

export function palermoShuttleQuote(rawTime: string, holiday: boolean): ShuttleQuote | null {
  const time = normalizeTime(rawTime);
  if (!time) return null;
  if (holiday) return { price: SHUTTLE_PRICE_PALERMO_PEAK, peak: true, reason: 'holiday' };
  if (isShuttleNight(time)) return { price: SHUTTLE_PRICE_PALERMO_PEAK, peak: true, reason: 'night' };
  return { price: SHUTTLE_PRICE_PALERMO, peak: false, reason: 'standard' };
}
