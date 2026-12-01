// Alcuni motori non hanno Intl.DateTimeFormat#formatRange, usato da src/site/eventDate.ts:
// senza questo ripiego («inizio – fine») le date degli eventi di più giorni farebbero crashare.
export function installFormatRangeFallback(DateTimeFormat: { prototype: object } = Intl.DateTimeFormat): void {
  const prototype = DateTimeFormat.prototype as { formatRange?: unknown };
  if (typeof prototype.formatRange === 'function') return;
  Object.defineProperty(prototype, 'formatRange', {
    configurable: true,
    writable: true,
    value(this: { format(date: Date): string }, start: Date, end: Date): string {
      const from = this.format(start);
      const to = this.format(end);
      return from === to ? from : `${from} – ${to}`;
    },
  });
}
