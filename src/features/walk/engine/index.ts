// Motore di navigazione a piedi: percorso sul grafo di OpenStreetMap incluso nell'app e guida passo
// passo dai fix del GPS. Funzioni pure, senza rete e senza React. Vedi README.md.
export { advance, startWalk } from './guide';
export { isInWalkArea, planWalk } from './plan';
export type { Fix, GuideEvent, Maneuver, PlanResult, Step, WalkPlan, WalkState, WalkStop } from './types';
