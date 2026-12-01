// Token di design: UNICO posto dei valori. Fonte: ../Siciliahost.it/DESIGN.md, registro delle
// «pagine di navigazione» (bordi sottili, ombre morbide, pillole, angoli morbidi). Il registro
// incorniciato (`framed`, `shadow.sun`) serve a funnel, Guest Hub ed eventi.
import type { TextStyle } from 'react-native';

export const colors = {
  ombra: '#211E18',
  ombra70: 'rgba(33, 30, 24, 0.72)',
  ombra45: 'rgba(33, 30, 24, 0.66)',
  ombra25: 'rgba(33, 30, 24, 0.22)',
  ombra12: 'rgba(33, 30, 24, 0.12)',
  calce: '#FBF5E9',
  calcePuro: '#FFFDF7',
  sole: '#EBA83B',
  soleVelo: 'rgba(235, 168, 59, 0.35)',
  soleScuro: '#8A5A0B', // il giallo leggibile come testo (avvisi)
  cielo: '#1C63C4',
  corallo: '#C9481F', // l'unico colore che significa «fai questo»: un solo invito per schermata
  coralloFondo: '#A63A18',
  verde: '#2F7A47',
  verdeVelo: 'rgba(47, 122, 71, 0.14)', // cerchio delle icone nei riquadri
} as const;

export type ColorName = keyof typeof colors;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, gutter: 20, xl: 24, section: 32 } as const;

export const radius = { postcard: 4, window: 10, soft: 14, pill: 999 } as const;

// Nomi delle famiglie caricate in theme/fonts.ts. Con i font statici di Expo il peso è nel nome:
// non usare `fontWeight` insieme a queste famiglie.
export const fonts = {
  displayMedium: 'BricolageGrotesque_500Medium',
  displayBold: 'BricolageGrotesque_700Bold',
  displayHeavy: 'BricolageGrotesque_800ExtraBold',
  body: 'Karla_400Regular',
  bodyMedium: 'Karla_500Medium',
  bodyBold: 'Karla_700Bold',
  // Regola «biglietto»: il monospazio è solo per un prezzo o una data.
  mono: 'JetBrainsMono_500Medium',
  monoBold: 'JetBrainsMono_700Bold',
} as const;

const poster = (size: number) => size * -0.02;
const tabular: TextStyle['fontVariant'] = ['tabular-nums'];

export const type = {
  display: { fontFamily: fonts.displayHeavy, fontSize: 32, lineHeight: 38, letterSpacing: poster(32) },
  title: { fontFamily: fonts.displayHeavy, fontSize: 22, lineHeight: 28, letterSpacing: poster(22) },
  headline: { fontFamily: fonts.displayBold, fontSize: 20, lineHeight: 26, letterSpacing: poster(20) },
  cardTitle: { fontFamily: fonts.displayBold, fontSize: 17, lineHeight: 23, letterSpacing: poster(17) },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24 },
  bodyStrong: { fontFamily: fonts.bodyBold, fontSize: 16, lineHeight: 24 },
  small: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: fonts.bodyBold, fontSize: 12, lineHeight: 16 },
  button: { fontFamily: fonts.bodyBold, fontSize: 16, lineHeight: 20 },
  price: { fontFamily: fonts.monoBold, fontSize: 16, lineHeight: 22, fontVariant: tabular },
  date: { fontFamily: fonts.mono, fontSize: 14, lineHeight: 20, fontVariant: tabular },
} satisfies Record<string, TextStyle>;

export type TextVariant = keyof typeof type;

// Valori di site/tailwind.config.ts (boxShadow). `soft` appoggia un controllo sul fondo, `lift`
// solleva uno strato sopra la pagina; `sun` è l'ombra netta del registro incorniciato.
export const shadow = {
  soft: { boxShadow: '0px 1px 2px rgba(33,30,24,0.06), 0px 10px 28px -14px rgba(33,30,24,0.24)' },
  lift: { boxShadow: '0px 2px 6px rgba(33,30,24,0.08), 0px 20px 44px -18px rgba(33,30,24,0.34)' },
  sun: { boxShadow: '8px 10px 0px -2px rgba(33,30,24,0.14), 0px 18px 34px -16px rgba(33,30,24,0.35)' },
} as const;

// Altezza minima di un controllo toccabile.
export const touch = { min: 44, button: 48 } as const;

export const theme = { colors, spacing, radius, fonts, type, shadow, touch } as const;
