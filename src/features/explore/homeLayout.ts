// Le misure del megamenù e della griglia delle case, in funzioni pure (si provano a 320, 360, 437 dp senza vedere lo schermo).
import { spacing } from '@/theme';

/** Distanza tra le colonne di case e tra i due pulsanti del megamenù. */
export const HOME_GAP = spacing.md;
/** Distanza tra una fila di case e la successiva (sotto la foto c'è il testo: serve più aria). */
export const HOME_ROW_GAP = spacing.xl;
/** Larghezza minima di una casa a testo normale: sotto, si passa a una colonna. */
export const HOUSE_MIN_WIDTH = 140;
/** Larghezza minima di un pulsante del megamenù a testo normale (icona e «Soggiorni»). */
export const MENU_MIN_WIDTH = 120;
/** Dalla larghezza di un tablet o di un Fold aperto (due pannelli da ~437) le colonne crescono. */
export const WIDE_WINDOW = 600;
export const MAX_COLUMNS = 2;
export const MAX_COLUMNS_WIDE = 4;

/**
 * Quante colonne stanno in `available` dp: ognuna larga almeno `minWidth` × la dimensione del testo
 * (da 1× a 2×), così con i caratteri grandi i nomi non si tagliano e si passa a una colonna.
 */
export function tileColumns(available: number, fontScale: number, minWidth: number, max: number, gap: number = HOME_GAP): number {
  const scaled = minWidth * Math.min(Math.max(fontScale, 1), 2);
  return Math.min(max, Math.max(1, Math.floor((available + gap) / (scaled + gap))));
}

export function houseColumns(available: number, fontScale: number, windowWidth: number): number {
  return tileColumns(available, fontScale, HOUSE_MIN_WIDTH, windowWidth >= WIDE_WINDOW ? MAX_COLUMNS_WIDE : MAX_COLUMNS);
}

/** Quattro pulsanti: 2 × 2 sul telefono, una sola fila su tablet e Fold aperto. */
export function menuColumns(available: number, fontScale: number, windowWidth: number = 0): number {
  return tileColumns(available, fontScale, MENU_MIN_WIDTH, windowWidth >= WIDE_WINDOW ? MAX_COLUMNS_WIDE : MAX_COLUMNS);
}

export function columnWidth(available: number, columns: number, gap: number = HOME_GAP): number {
  return Math.floor((available - gap * (columns - 1)) / columns);
}
