import type { LatLng, Sourced, Weekday, WeeklyHours } from '../../model';

export type DayPart = 'morning' | 'afternoon';

/**
 * Orari di un mercato. Solo Ballarò ha un orario ufficiale scritto (`fixed`); per gli altri la scheda
 * del Comune dice soltanto «la mattina» o «mattina e pomeriggio» (`loose`): non si calcola mai un
 * «aperto ora», si dice «di solito animato…».
 */
export interface MarketHours {
  fixed?: WeeklyHours;
  loose?: Partial<Record<Weekday, DayPart[]>>;
}

export interface Market extends Sourced {
  id: string;
  /** Nome proprio: non si traduce. */
  name: string;
  /** Vie e piazze come le scrive il Comune. */
  area: string;
  coordinates: LatLng;
  /** Da dove vengono le coordinate (voce di Wikidata, P625) e a che cosa si riferiscono. */
  coordinatesSource: string;
  hours: MarketHours;
  /** Piatti che la fonte dice di trovare lì (id di `Dish`). */
  dishes: string[];
  /** Pagina del Comune di Palermo («Palermo Welcome») e altre fonti. */
  moreSources: Sourced[];
}

/** Avvertenze: solo ciò che una fonte dice del piatto. Mai «senza glutine» o «vegano». */
export const DISH_WARNINGS = ['offal', 'gluten', 'sesame', 'dairy', 'eggs', 'nuts', 'fish', 'meat', 'lard', 'fried'] as const;
export type DishWarning = (typeof DISH_WARNINGS)[number];

export const DISH_KINDS = ['street', 'sweet'] as const;
export type DishKind = (typeof DISH_KINDS)[number];

/** Quando si mangia, se la fonte lo dice. */
export const DISH_WHEN = ['breakfast', 'anytime', 'santaLucia', 'easter', 'carnival', 'market'] as const;
export type DishWhen = (typeof DISH_WHEN)[number];

export interface Dish {
  id: string;
  /** Nome del piatto come si dice a Palermo: non si traduce. */
  name: string;
  kind: DishKind;
  /** Avvertenze sempre vere del piatto come lo descrive la fonte. */
  warnings: DishWarning[];
  /** Avvertenze di alcune versioni (ripieno, pane, condimento). */
  variantWarnings: DishWarning[];
  when: DishWhen[];
  /** Nell'elenco dei prodotti agroalimentari tradizionali (PAT) letto direttamente alla fonte. */
  pat: boolean;
  sources: Sourced[];
}

export interface WalkStop {
  market: string;
  /** Piatti da cercare, dalle fonti dei mercati. */
  dishes: string[];
}
