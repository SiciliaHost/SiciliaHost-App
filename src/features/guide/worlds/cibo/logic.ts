// Stato dei mercati, piatti del momento e percorso a piedi. Funzioni pure, ora di Roma.
import { distanceKm } from '../../geo';
import { openStatus, romeInstant } from '../../hours';
import type { LatLng } from '../../model';
import { addDays, needsTimetableRequest } from '../musei/calendar';

import { DISH_BY_ID, DISHES, FOOD_WALK, MARKET_BY_ID } from './data';
import type { DayPart, Dish, DishKind, Market } from './types';

export type MarketStatus =
  /** Orario ufficiale scritto e adesso è dentro. */
  | { state: 'open'; until: string }
  /** Orario ufficiale scritto e adesso è fuori. */
  | { state: 'closed'; next: { daysAhead: number; weekday: string; time: string } | null }
  /** La fonte dice solo «di solito»: nessun «aperto ora». */
  | { state: 'usually'; parts: DayPart[] }
  /** Uno dei cinque giorni di festa per cui il Comune dice di chiedere l'orario: nessun «aperto ora». */
  | { state: 'holiday' };

export function marketStatus(market: Market, now: Date): MarketStatus {
  const { weekday, date } = romeInstant(now);
  const fixed = market.hours.fixed;
  if (fixed && (fixed[weekday]?.length ?? 0) > 0) {
    if (needsTimetableRequest(date)) return { state: 'holiday' };
    const status = openStatus(fixed, now);
    if (status.state === 'open') return { state: 'open', until: status.until ?? '24:00' };
    return { state: 'closed', next: status.next };
  }
  const parts = market.hours.loose?.[weekday];
  if (parts && parts.length > 0) return { state: 'usually', parts };
  return { state: 'closed', next: null };
}

export function filterDishes(kind: DishKind | 'all'): Dish[] {
  return kind === 'all' ? DISHES : DISHES.filter((dish) => dish.kind === kind);
}

/** Il 13 dicembre (Santa Lucia) a Palermo si mangiano arancine e cuccìa; le panelle hanno una versione dolce. Si segnala nei 13 giorni prima. */
export interface SeasonalHighlight {
  event: 'santaLucia';
  dishes: string[];
  /** Giorni a Santa Lucia: 0 = oggi. */
  daysLeft: number;
}

export function seasonalHighlight(now: Date): SeasonalHighlight | null {
  const { date } = romeInstant(now);
  const year = Number(date.slice(0, 4));
  const day = `${year}-12-13`;
  for (let left = 0; left <= 12; left += 1) {
    if (addDays(date, left) === day) return { event: 'santaLucia', dishes: ['arancina', 'panelle'], daysLeft: left };
  }
  return null;
}

export interface WalkLeg {
  market: Market;
  dishes: Dish[];
  /** Distanza in linea d'aria dalla tappa precedente (null per la prima). */
  kmFromPrevious: number | null;
  status: MarketStatus;
}

export function planWalk(now: Date): { legs: WalkLeg[]; totalKm: number } {
  let previous: LatLng | null = null;
  let totalKm = 0;
  const legs = FOOD_WALK.map((stop) => {
    const market = MARKET_BY_ID[stop.market];
    const km = previous ? distanceKm(previous, market.coordinates) : null;
    if (km !== null) totalKm += km;
    previous = market.coordinates;
    return { market, dishes: stop.dishes.map((id) => DISH_BY_ID[id]), kmFromPrevious: km, status: marketStatus(market, now) };
  });
  return { legs, totalKm };
}
