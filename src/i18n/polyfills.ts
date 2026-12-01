// Da importare per primo (src/app/_layout.tsx). Hermes non ha tutto Intl: senza PluralRules i
// plurali ICU di use-intl non si formattano. Ogni polyfill si installa solo se manca il nativo.
// L'ORDINE degli import conta: nativeIntl fotografa il motore prima che qualcosa lo cambi.
import './nativeIntl';
import '@formatjs/intl-getcanonicallocales/polyfill.js';
import '@formatjs/intl-pluralrules/polyfill.js';
import '@formatjs/intl-pluralrules/locale-data/it.js';
import '@formatjs/intl-pluralrules/locale-data/en.js';
import '@formatjs/intl-pluralrules/locale-data/fr.js';
import '@formatjs/intl-pluralrules/locale-data/pl.js';
import { installFormatRangeFallback } from './formatRangeFallback';

installFormatRangeFallback();
