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
/**
 * Larghezza stimata di un'etichetta in Karla Bold 14: tre classi di lettere, tarate sul font per eccesso
 * («Soggiorni» 65,1 contro 64,5 veri; «Événements» 85,8 contro 81,4). Contare i caratteri non basta:
 * «Soggiorni» ha nove lettere ma cinque strette, e a 360 dp ci sta.
 */
export function labelWidth(title: string): number {
  return [...title].reduce((sum, char) => sum + (/[iIljftr]/.test(char) ? 4.5 : /[mMwW]/.test(char) ? 12.5 : 8.6), 0);
}
/** L'etichetta della barra non cresce oltre questo con i caratteri grandi. */
export const PILL_LABEL_MAX_SCALE = 1.2;
export const PILL_LABEL_SIZE = 14;

export interface PillLayoutInput {
  /** Larghezza della finestra. */
  width: number;
  fontScale: number;
  /** Quante voci. */
  count: number;
  /** Larghezza del titolo più largo a testo normale (`labelWidth`). */
  widestLabel: number;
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

export function pillLayout({ width, fontScale, count, widestLabel }: PillLayoutInput): PillLayout {
  // Sui telefoni stretti la pillola si avvicina ai bordi: 12 invece di 20.
  const margin = width < 380 ? 12 : 20;
  const gap = count > 4 ? 2 : 4;
  const dock = width - margin * 2;
  const scale = Math.min(Math.max(fontScale, 1), PILL_LABEL_MAX_SCALE);
  const label = Math.ceil(widestLabel * scale);
  const idle = (count - 1) * (PILL_ITEM + gap);
  const focused = ICON + PILL_FOCUSED_PADDING * 2 + PILL_LABEL_MARGIN + label;
  const needed = CHROME + idle + focused;
  return { margin, gap, showLabel: needed <= dock, needed };
}
