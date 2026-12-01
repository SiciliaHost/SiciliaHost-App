// Date di un soggiorno: giorni «nudi» (YYYY-MM-DD), formattati in UTC perché il fuso del
// telefono non li sposti. Solo Intl.DateTimeFormat#format (vedi le trappole di CLAUDE.md).
const toDate = (iso: string) => new Date(`${iso}T00:00:00Z`);

function format(iso: string, language: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(language, { ...options, timeZone: 'UTC' }).format(toDate(iso));
}

export const shortDate = (iso: string, language: string) => format(iso, language, { day: 'numeric', month: 'short' });

export const longDate = (iso: string, language: string) =>
  format(iso, language, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export const monthTitle = (year: number, month: number, language: string) =>
  new Intl.DateTimeFormat(language, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(year, month, 1)));

/** Le iniziali dei giorni, da lunedì (il 1° gennaio 2024 era un lunedì). */
export function weekdayInitials(language: string): string[] {
  const formatter = new Intl.DateTimeFormat(language, { weekday: 'narrow', timeZone: 'UTC' });
  return Array.from({ length: 7 }, (_, i) => formatter.format(new Date(Date.UTC(2024, 0, 1 + i))));
}

/** «10 dic – 14 dic», oppure «10 dic – …» mentre manca la partenza. */
export function dateSpan(checkIn: string, checkOut: string | undefined, language: string): string {
  return `${shortDate(checkIn, language)} – ${checkOut ? shortDate(checkOut, language) : '…'}`;
}
