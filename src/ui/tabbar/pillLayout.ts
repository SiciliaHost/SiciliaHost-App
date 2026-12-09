// Quanto sta nella pillola: funzione pura, così si prova a 320, 360 e 437 dp senza vedere lo
// schermo. Con cinque voci su un telefono stretto l'etichetta della voce attiva non ci sta: in quel
// caso la voce attiva resta solo icona (l'etichetta resta quella accessibile) invece di
// accorciarsi in «Sogg…». Vale per tutte le voci insieme, così la barra non cambia aspetto da una
// scheda all'altra.

/** Lato minimo di una voce (48 nella barra, DESIGN.md). */
export const PILL_ITEM = 48;
/** Icona della voce. */
const ICON = 24;
/** Bordo della pillola (1 per lato) + rientro della riga (4 per lato). */
const CHROME = 2 + 8;
/** Rientro orizzontale e distanza dall'icona della voce attiva con etichetta. */
export const PILL_FOCUSED_PADDING = 12;
export const PILL_LABEL_MARGIN = 6;
/** Larghezza media di un carattere dell'etichetta (Karla Bold 14) e margine di sicurezza. */
const CHAR_WIDTH = 7.6;
const SLACK = 4;
/** L'etichetta della barra non cresce oltre questo con i caratteri grandi. */
export const PILL_LABEL_MAX_SCALE = 1.2;
export const PILL_LABEL_SIZE = 14;

export interface PillLayoutInput {
  /** Larghezza della finestra. */
  width: number;
  fontScale: number;
  /** Quante voci. */
  count: number;
  /** Lunghezza in caratteri del titolo più lungo. */
  longestLabel: number;
}

export interface PillLayout {
  /** Distanza della pillola dai bordi laterali. */
  margin: number;
  /** Distanza tra le voci. */
  gap: number;
  /** La voce attiva mostra la sua etichetta. */
  showLabel: boolean;
  /** Larghezza che serve alla barra con l'etichetta (per i test). */
  needed: number;
}

export function pillLayout({ width, fontScale, count, longestLabel }: PillLayoutInput): PillLayout {
  // Sui telefoni stretti la pillola si avvicina ai bordi: 12 invece di 20.
  const margin = width < 380 ? 12 : 20;
  const gap = count > 4 ? 2 : 4;
  const dock = width - margin * 2;
  const scale = Math.min(Math.max(fontScale, 1), PILL_LABEL_MAX_SCALE);
  const label = Math.ceil(longestLabel * CHAR_WIDTH * scale);
  const idle = (count - 1) * (PILL_ITEM + gap);
  const focused = ICON + PILL_FOCUSED_PADDING * 2 + PILL_LABEL_MARGIN + label;
  const needed = CHROME + idle + focused + SLACK;
  return { margin, gap, showLabel: needed <= dock, needed };
}
