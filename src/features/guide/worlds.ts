// I sei sottomondi della Guida e il colore d'accento di ciascuno. L'accento è il campo pieno della
// fascia con il titolo (testo calce puro sopra: ogni coppia passa 4,5:1, lo controlla un test).
// Sono i colori del tema, tranne il turchese del mare: un solo valore nuovo, scelto per stare
// accanto a Cielo e a Verde fico d'India senza confondersi con nessuno dei due.
import { colors } from '@/theme';

export const GUIDE_WORLD_IDS = ['aeroporto', 'spiagge', 'cibo', 'musei', 'gite', 'numeri'] as const;
export type GuideWorldId = (typeof GUIDE_WORLD_IDS)[number];

export const SEA_TEAL = '#0E6B73';

export interface WorldStyle {
  id: GuideWorldId;
  /** Colore pieno della fascia del titolo. */
  accent: string;
  /** Rotta del sottomondo. */
  href: `/guida/${GuideWorldId}`;
}

export const WORLD_STYLES: Record<GuideWorldId, WorldStyle> = {
  aeroporto: { id: 'aeroporto', accent: colors.cielo, href: '/guida/aeroporto' },
  spiagge: { id: 'spiagge', accent: SEA_TEAL, href: '/guida/spiagge' },
  cibo: { id: 'cibo', accent: colors.coralloFondo, href: '/guida/cibo' },
  musei: { id: 'musei', accent: colors.soleScuro, href: '/guida/musei' },
  gite: { id: 'gite', accent: colors.verde, href: '/guida/gite' },
  numeri: { id: 'numeri', accent: colors.ombra, href: '/guida/numeri' },
};

export const isGuideWorld = (value: unknown): value is GuideWorldId =>
  typeof value === 'string' && (GUIDE_WORLD_IDS as readonly string[]).includes(value);
