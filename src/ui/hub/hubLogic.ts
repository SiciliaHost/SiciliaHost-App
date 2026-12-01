// Logica pura del menu a riquadri (come HubPreview e visibleSections dell'app host).

/** Anteprima di un riquadro: una o due righe con i dati veri e, se serve attenzione, un avviso. */
export interface HubPreview {
  lines: string[];
  alert?: string | null;
}

/** Larghezza minima di un riquadro con il testo a dimensione normale. */
export const HUB_MIN_TILE = 150;
export const HUB_PREVIEW_LINES = 2;

/** Colonne adattive: con i caratteri grandi (fino a 2×) i riquadri si allargano. */
export function hubColumns(availableWidth: number, fontScale: number, gap: number): number {
  const minWidth = HUB_MIN_TILE * Math.min(Math.max(fontScale, 1), 2);
  return Math.max(1, Math.floor((availableWidth + gap) / (minWidth + gap)));
}

export function hubTileWidth(availableWidth: number, columns: number, gap: number): number {
  return Math.floor((availableWidth - gap * (columns - 1)) / columns);
}

/** Le righe da mostrare: senza vuoti, al massimo due. Si può passare `condizione && 'riga'`. */
export function previewLines(lines: (string | null | undefined | false)[]): string[] {
  return lines
    .map((line) => (typeof line === 'string' ? line.trim() : ''))
    .filter(Boolean)
    .slice(0, HUB_PREVIEW_LINES);
}

/** Una sezione senza dati si nasconde con visible: false. */
export function visibleSections<T extends { visible?: boolean }>(sections: T[]): T[] {
  return sections.filter((section) => section.visible !== false);
}

export function hubTileAccessibilityLabel(title: string, preview: HubPreview): string {
  return [title, ...previewLines(preview.lines), preview.alert].filter(Boolean).join('. ');
}
