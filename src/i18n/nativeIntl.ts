// Fotografa ciò che il motore offre DA SOLO, prima dei polyfill (lo mostra dev/formati).
// Va importato prima di ogni polyfill.
const dateTimeFormat = typeof Intl !== 'undefined' ? Intl.DateTimeFormat : undefined;

export const nativeIntl = {
  hermes: typeof (globalThis as { HermesInternal?: unknown }).HermesInternal !== 'undefined',
  pluralRules: typeof Intl !== 'undefined' && typeof Intl.PluralRules === 'function',
  formatRange: typeof (dateTimeFormat?.prototype as { formatRange?: unknown } | undefined)?.formatRange === 'function',
  relativeTimeFormat: typeof Intl !== 'undefined' && typeof (Intl as { RelativeTimeFormat?: unknown }).RelativeTimeFormat === 'function',
  listFormat: typeof Intl !== 'undefined' && typeof (Intl as { ListFormat?: unknown }).ListFormat === 'function',
};
