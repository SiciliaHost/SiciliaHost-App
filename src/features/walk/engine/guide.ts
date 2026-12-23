// La guida lungo il percorso: funzioni pure, e l'unico orologio è `fix.at`.
import { minutesFor, planWalk } from './plan';
import { metersBetween, projectOnSegment, toX, toY } from './projection';
import type { Fix, GuideEvent, GuideMemory, WalkPlan, WalkState } from './types';

const MAX_ACCURACY_M = 60;
const MAX_SPEED_MS = 4;
/** Fix «impossibili» ma coerenti fra loro dopo i quali si crede a loro. */
const JUMPS_TO_BELIEVE = 4;
const SOON_M = 40;
const NOW_M = 12;
const ARRIVE_M = 20;
const OFF_MIN_M = 30;
const OFF_AFTER_MS = 12_000;
/** Con un GPS impreciso si aspetta un po' di più prima di dire «fuori percorso». */
const OFF_AFTER_WEAK_MS = 15_000;
const OFF_MIN_FIXES = 3;
const REROUTE_EVERY_MS = 20_000;
/** Entro questi metri dall'inizio della tratta vale il margine del posto da cui si parte. */
const LEG_START_M = 40;

const freshMemory = (lastRerouteAt: number | null, slackM: number | null = null): GuideMemory => ({
  soon: [],
  now: [],
  offSince: null,
  offCount: 0,
  offLat: 0,
  offLng: 0,
  lastRerouteAt,
  slackM,
  jumps: [],
});

export function startWalk(plan: WalkPlan): WalkState {
  return describe({
    plan,
    progressM: 0,
    remainingM: plan.meters,
    remainingMinutes: plan.minutes,
    nextStep: null,
    nextInM: 0,
    stopIndex: 0,
    offRoute: false,
    finished: false,
    lastFix: null,
    internal: freshMemory(null),
  });
}

/** Ricalcola i campi derivati dal progresso (modifica solo l'oggetto appena creato). */
function describe(state: WalkState): WalkState {
  const { plan, progressM, finished } = state;
  state.remainingM = finished ? 0 : Math.max(0, plan.meters - progressM);
  state.remainingMinutes = minutesFor(state.remainingM);
  const next = finished
    ? null
    : (plan.steps.find((s) => s.maneuver !== 'depart' && s.atM > progressM - 5 && (s.stopIndex === undefined || s.stopIndex >= state.stopIndex)) ?? null);
  state.nextStep = next;
  state.nextInM = next ? Math.max(0, next.atM - progressM) : 0;
  return state;
}

interface Match {
  s: number;
  d: number;
}

// Le lunghezze del percorso si calcolano una volta per piano.
const measures = new WeakMap<WalkPlan, { x: Float64Array; y: Float64Array; at: Float64Array }>();

function measure(plan: WalkPlan) {
  let found = measures.get(plan);
  if (!found) {
    const n = plan.path.length;
    found = { x: new Float64Array(n), y: new Float64Array(n), at: new Float64Array(n) };
    for (let i = 0; i < n; i++) {
      found.x[i] = toX(plan.path[i][1]);
      found.y[i] = toY(plan.path[i][0]);
      if (i > 0) found.at[i] = found.at[i - 1] + Math.hypot(found.x[i] - found.x[i - 1], found.y[i] - found.y[i - 1]);
    }
    measures.set(plan, found);
  }
  return found;
}

/**
 * Il punto del percorso fra `lo` e `hi` metri che meglio spiega il fix: conta la distanza laterale e,
 * in piccola parte, quanto ci si allontana dal progresso atteso (così due tratti vicini non si confondono).
 */
function match(plan: WalkPlan, fix: Fix, lo: number, hi: number, expected: number): Match | null {
  const { x, y, at } = measure(plan);
  const px = toX(fix.lng);
  const py = toY(fix.lat);
  let best: Match | null = null;
  let bestScore = Infinity;
  for (let i = 0; i < at.length - 1; i++) {
    const length = at[i + 1] - at[i];
    if (at[i + 1] < lo || at[i] > hi) continue;
    let { t } = projectOnSegment(px, py, x[i], y[i], x[i + 1], y[i + 1]);
    if (length > 0) t = Math.min(Math.max(t, (lo - at[i]) / length), (hi - at[i]) / length, 1);
    const d = Math.hypot(px - x[i] - t * (x[i + 1] - x[i]), py - y[i] - t * (y[i + 1] - y[i]));
    const s = at[i] + t * length;
    const score = d + 0.12 * Math.abs(s - expected);
    if (score < bestScore) {
      bestScore = score;
      best = { s, d };
    }
  }
  return best;
}

function clearOff(memory: GuideMemory): void {
  memory.offSince = null;
  memory.offCount = 0;
  memory.offLat = 0;
  memory.offLng = 0;
}

/** Il punto di strada dove comincia la tratta verso la tappa `stopIndex`. */
function legBeginning(plan: WalkPlan, stopIndex: number): { lat: number; lng: number } {
  const previous = plan.steps.find((s) => s.maneuver === 'arrive' && s.stopIndex === stopIndex - 1);
  return previous ?? { lat: plan.path[0][0], lng: plan.path[0][1] };
}

export function advance(state: WalkState, fix: Fix): { state: WalkState; events: GuideEvent[] } {
  const events: GuideEvent[] = [];
  const unchanged = { state, events };
  if (state.finished || !(fix.accuracyM <= MAX_ACCURACY_M)) return unchanged;
  const previous = state.lastFix;
  const memory: GuideMemory = { ...state.internal, soon: [...state.internal.soon], now: [...state.internal.now] };
  let jumped = false;
  if (previous) {
    if (fix.at <= previous.at) return unchanged;
    const reachable = (a: Fix, b: Fix) => metersBetween(a, b) <= (MAX_SPEED_MS * (b.at - a.at)) / 1000 + a.accuracyM + b.accuracyM;
    if (!reachable(previous, fix)) {
      const last = memory.jumps[memory.jumps.length - 1];
      const run = last && fix.at > last.at && reachable(last, fix) ? [...memory.jumps, fix] : [fix];
      if (run.length < JUMPS_TO_BELIEVE) return { state: { ...state, internal: { ...memory, jumps: run } }, events };
      jumped = true;
    }
  }
  memory.jumps = [];

  let next: WalkState = { ...state, lastFix: fix, internal: memory };
  const { plan } = state;
  const seconds = previous ? (fix.at - previous.at) / 1000 : 0;
  const tolerance = Math.max(OFF_MIN_M, 1.8 * fix.accuracyM);
  const legStart = (i: number) => (i > 0 ? plan.stopAtM[i - 1] : 0);

  // La finestra di ricerca: un po' indietro per il rumore, avanti quanto si può aver camminato.
  const lo = Math.max(legStart(next.stopIndex), state.progressM - 30 - fix.accuracyM);
  const hi = Math.min(plan.stopAtM[next.stopIndex], state.progressM + 30 + fix.accuracyM + 2.5 * seconds);
  const expected = state.progressM + Math.min(1.25 * seconds, 2 * fix.accuracyM + 10);
  let found = match(plan, fix, lo, Math.max(lo, hi), expected);
  let relocated = false;

  // Dopo un vuoto di segnale (o un salto creduto) la tappa può essere già alle spalle.
  if ((!found || found.d > tolerance) && (seconds > 20 || jumped) && next.stopIndex < plan.stops.length - 1) {
    const stopAt = plan.stopAtM[next.stopIndex];
    const ahead = match(plan, fix, stopAt, Math.min(plan.stopAtM[next.stopIndex + 1], state.progressM + 60 + 2.5 * seconds), stopAt);
    if (ahead && ahead.d <= tolerance) {
      events.push({ type: 'stop-reached', stopIndex: next.stopIndex, last: false });
      next.stopIndex++;
      found = ahead;
      relocated = true;
    }
  }
  // Fuori percorso da un po' (o dopo un salto): si può rientrare in qualunque punto della tratta, ma vicino.
  const lost = state.offRoute || jumped || (memory.offSince !== null && fix.at - memory.offSince >= OFF_AFTER_MS / 2);
  if ((!found || found.d > tolerance) && lost) {
    const anywhere = match(plan, fix, legStart(next.stopIndex), plan.stopAtM[next.stopIndex], state.progressM);
    if (anywhere && anywhere.d <= Math.max(20, fix.accuracyM)) {
      found = anywhere;
      relocated = true;
    }
  }

  const onRoute = found !== null && found.d <= tolerance;
  // Ancora nel posto da cui parte la tratta, lontano dalla strada: né sul percorso né fuori.
  const begin = legBeginning(plan, next.stopIndex);
  memory.slackM ??= metersBetween(fix, begin);
  const idle = !onRoute && state.progressM - legStart(next.stopIndex) <= LEG_START_M && metersBetween(fix, begin) <= memory.slackM + tolerance;
  if (found && onRoute) {
    // Con fix imprecisi il progresso si sposta solo in parte verso la misura: meno sbalzi.
    const gain = relocated || !previous ? 1 : Math.min(1, Math.max(0.3, 12 / fix.accuracyM));
    next.progressM = relocated ? found.s : state.progressM + gain * (found.s - state.progressM);
    next.offRoute = false;
    clearOff(memory);
  } else if (idle) {
    next.offRoute = false;
    clearOff(memory);
  } else {
    memory.offSince ??= fix.at;
    memory.offCount++;
    memory.offLat += fix.lat;
    memory.offLng += fix.lng;
  }

  // Tappe raggiunte: vicino al luogo, o alla fine del tratto di strada che lo serve.
  while (next.stopIndex < plan.stops.length) {
    const i = next.stopIndex;
    const stopAt = plan.stopAtM[i];
    const arrival = plan.steps.find((s) => s.maneuver === 'arrive' && s.stopIndex === i);
    const reached =
      metersBetween(fix, plan.stops[i]) <= ARRIVE_M ||
      (next.progressM >= stopAt - 40 && arrival !== undefined && metersBetween(fix, arrival) <= ARRIVE_M) ||
      (onRoute && next.progressM >= stopAt - NOW_M);
    if (!reached) break;
    const last = i === plan.stops.length - 1;
    events.push({ type: 'stop-reached', stopIndex: i, last });
    next.stopIndex++;
    next.progressM = stopAt;
    next.offRoute = false;
    clearOff(memory);
    // La tratta seguente comincia dove si trova la tappa, che può stare dentro un parco o un cortile.
    memory.slackM = arrival ? metersBetween(plan.stops[i], arrival) : 0;
    if (last) {
      next.finished = true;
      return { state: describe(next), events };
    }
    break;
  }

  if (memory.offSince !== null) {
    // Fuori percorso solo se dura, con più fix, e anche la loro media è fuori: non un singolo rimbalzo.
    if (!next.offRoute && memory.offCount >= OFF_MIN_FIXES && fix.at - memory.offSince >= (fix.accuracyM > 20 ? OFF_AFTER_WEAK_MS : OFF_AFTER_MS)) {
      const mean: Fix = { ...fix, lat: memory.offLat / memory.offCount, lng: memory.offLng / memory.offCount };
      const around = match(plan, mean, legStart(next.stopIndex), plan.stopAtM[next.stopIndex], next.progressM);
      if (!around || around.d > OFF_MIN_M * 0.8) {
        next.offRoute = true;
        events.push({ type: 'off-route' });
      }
    }
    if (next.offRoute && (memory.lastRerouteAt === null || fix.at - memory.lastRerouteAt >= REROUTE_EVERY_MS)) {
      memory.lastRerouteAt = fix.at;
      const rerouted = reroute(plan, next.stopIndex, fix);
      if (rerouted) {
        const [lat, lng] = rerouted.path[0];
        next = { ...next, plan: rerouted, progressM: 0, offRoute: false, internal: freshMemory(fix.at, metersBetween(fix, { lat, lng })) };
        events.push({ type: 'rerouted' });
        return { state: describe(next), events };
      }
    }
    return { state: describe(next), events };
  }

  announce(next, events);
  return { state: describe(next), events };
}

/** Un annuncio 'soon' e uno 'now' per la prossima svolta, ciascuno una volta sola. */
function announce(state: WalkState, events: GuideEvent[]): void {
  const { plan, progressM, internal } = state;
  const index = plan.steps.findIndex((s, i) => s.maneuver !== 'depart' && s.maneuver !== 'arrive' && s.atM > progressM - 15 && !internal.now.includes(i));
  if (index < 0) return;
  const step = plan.steps[index];
  // Le svolte della tratta successiva si annunciano dopo aver raggiunto la tappa.
  if (step.atM > plan.stopAtM[state.stopIndex]) return;
  const inM = Math.max(0, step.atM - progressM);
  if (inM <= NOW_M) {
    internal.now.push(index);
    if (!internal.soon.includes(index)) internal.soon.push(index);
    events.push({ type: 'turn', phase: 'now', step, inM });
  } else if (inM <= SOON_M && !internal.soon.includes(index)) {
    internal.soon.push(index);
    events.push({ type: 'turn', phase: 'soon', step, inM });
  }
}

/**
 * Nuovo percorso dal punto attuale verso le tappe rimaste. Gli indici delle tappe non cambiano:
 * quelle già raggiunte restano in `stops`, con `stopAtM` a 0.
 */
function reroute(plan: WalkPlan, done: number, fix: Fix): WalkPlan | null {
  const result = planWalk(fix, plan.stops.slice(done));
  if (!result.ok) return null;
  const { path, steps, meters, minutes, stopAtM } = result.plan;
  return {
    stops: plan.stops,
    path,
    steps: steps.map((s) => (s.stopIndex === undefined ? s : { ...s, stopIndex: s.stopIndex + done })),
    meters,
    minutes,
    stopAtM: [...new Array<number>(done).fill(0), ...stopAtM],
  };
}
