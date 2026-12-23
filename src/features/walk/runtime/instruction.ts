// Che cosa dire adesso: funzione pura sullo stato del motore.
import type { Maneuver, WalkState } from '../engine';

/** Entro questi metri dall'inizio di una tratta vale la strada di partenza. */
const DEPART_WINDOW_M = 30;
/** La prossima svolta più vicina di così ha la precedenza sulla strada di partenza. */
const DEPART_YIELD_M = 40;

export interface Instruction {
  maneuver: Maneuver;
  street: string | null;
  /** Metri alla manovra; null per la partenza (si va subito). */
  meters: number | null;
  /** Solo per 'arrive': il nome della tappa. */
  name: string | null;
}

/** Metri «da dire»: al decametro. */
export const roundMeters = (meters: number): number => Math.max(10, Math.round(meters / 10) * 10);

export function currentInstruction(state: WalkState): Instruction | null {
  const { plan, progressM, stopIndex, nextStep, nextInM, finished } = state;
  if (finished) return null;
  const legStart = stopIndex > 0 ? plan.stopAtM[stopIndex - 1] : 0;
  if (progressM - legStart <= DEPART_WINDOW_M && (!nextStep || nextInM > DEPART_YIELD_M)) {
    // Le pieghe accanto a partenza e tappe non diventano svolte: questa strada è l'unica indicazione.
    const depart = plan.steps.filter((step) => step.maneuver === 'depart' && step.atM <= progressM + 1).at(-1);
    if (depart) return { maneuver: 'depart', street: depart.street, meters: null, name: null };
  }
  if (!nextStep) return null;
  return {
    maneuver: nextStep.maneuver,
    street: nextStep.street,
    meters: roundMeters(nextInM),
    name: nextStep.stopIndex === undefined ? null : (plan.stops[nextStep.stopIndex]?.name ?? null),
  };
}
