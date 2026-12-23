// Tipi pubblici del motore di navigazione a piedi (contratto in docs/superpowers/plans/2026-12-23-navigazione-schede.md).

/** Una posizione del GPS; `at` è in millisecondi dall'epoca ed è l'unico orologio del motore. */
export interface Fix {
  lat: number;
  lng: number;
  accuracyM: number;
  at: number;
}

export interface WalkStop {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

export type Maneuver = 'depart' | 'straight' | 'slight-left' | 'left' | 'sharp-left' | 'slight-right' | 'right' | 'sharp-right' | 'uturn' | 'arrive';

export interface Step {
  maneuver: Maneuver;
  /** Nome della strada che si imbocca, quando OpenStreetMap lo ha. */
  street: string | null;
  lat: number;
  lng: number;
  /** Metri dall'inizio del percorso. */
  atM: number;
  /** Solo per 'arrive': indice della tappa in `plan.stops`. */
  stopIndex?: number;
}

export interface WalkPlan {
  stops: WalkStop[];
  /** Punti [lat, lng] lungo le strade. */
  path: [number, number][];
  steps: Step[];
  meters: number;
  minutes: number;
  /** Per ogni tappa, i metri dall'inizio del percorso (0 per quelle già raggiunte prima di un ricalcolo). */
  stopAtM: number[];
}

export type PlanResult = { ok: true; plan: WalkPlan } | { ok: false; reason: 'outside' | 'unreachable' };

export type GuideEvent =
  | { type: 'turn'; phase: 'soon' | 'now'; step: Step; inM: number }
  | { type: 'stop-reached'; stopIndex: number; last: boolean }
  | { type: 'off-route' }
  | { type: 'rerouted' };

export interface WalkState {
  plan: WalkPlan;
  progressM: number;
  remainingM: number;
  remainingMinutes: number;
  nextStep: Step | null;
  nextInM: number;
  stopIndex: number;
  offRoute: boolean;
  finished: boolean;
  lastFix: Fix | null;
  /** Memoria interna del motore: chi usa lo stato non la legge e non la modifica. */
  internal: GuideMemory;
}

export interface GuideMemory {
  /** Svolte già annunciate, per indice in `plan.steps`. */
  soon: number[];
  now: number[];
  /** Ora del primo fix fuori percorso della serie in corso, e somma delle loro posizioni. */
  offSince: number | null;
  offCount: number;
  offLat: number;
  offLng: number;
  lastRerouteAt: number | null;
  /**
   * Quanto il posto dove comincia la tratta sta fuori dalla strada (una piazza, un parco): finché si
   * resta lì non si è fuori percorso. null prima del primo fix.
   */
  slackM: number | null;
  /** Fix scartati come salti impossibili: se continuano coerenti fra loro, è lo stato a essere sbagliato. */
  jumps: Fix[];
}
