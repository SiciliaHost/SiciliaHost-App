// I tracciati che servono anche fuori da `Icon` (la mappa è una pagina a parte e li mette nel suo CSS).
export interface GlyphPath {
  d: string;
  /** Il punto Sole. */
  accent: [number, number];
}

export const BUS_GLYPH: GlyphPath = {
  d: 'M6 4.500h12a1 1 0 0 1 1 1V17H5V5.500a1 1 0 0 1 1-1ZM5 11.500h14M7.500 17v2.500M16.500 17v2.500',
  accent: [8.5, 14.3],
};
export const TRAIN_GLYPH: GlyphPath = {
  d: 'M7 3.500h10a2 2 0 0 1 2 2V15a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V5.500a2 2 0 0 1 2-2ZM5 10.500h14M8 21l2-3M16 21l-2-3',
  accent: [8.5, 14],
};
