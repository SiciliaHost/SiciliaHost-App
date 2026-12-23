# Piano: agenti, proprietà dei file, contratti

Spec: `../specs/2026-12-23-navigazione-schede-design.md`. Ramo comune `feat/navigazione-e-schede`.
Ogni agente ha un worktree e un ramo, tocca **solo** i suoi file e fa commit lì. Niente push.

## Regole per tutti

- Leggere `CLAUDE.md`, `docs/interfaccia.md`, `src/features/guide/README.md`. Per le schermate:
  `DESIGN.md` e la skill impeccable.
- I moduli si risolvono dal `node_modules` del checkout principale: niente `npm install` nel worktree,
  nessuna dipendenza nuova, nessuna build Android, nessun emulatore.
- Controlli in parallelo e senza saturare la macchina: `npm run typecheck`, `npx eslint <file toccati>`,
  `npx jest --ci --maxWorkers=2 <test toccati>`; la suite intera una volta sola, alla fine.
- Testi in it/en/fr/pl. Mai fatti inventati: fonte letta davvero, o il dato non entra.
- Verso l'esterno solo User-Agent generico `CityGuideDataBuilder/1.0`, richieste distanziate.

## Ondata 1

| Agente | Ramo | File |
|---|---|---|
| A Basi UI | `feat/nav-basi` | `src/ui/sheet/`, `src/ui/filters/`, `src/ui/photos/`, `src/ui/index.ts`, `src/features/explore/components/{Sheet,Gallery}.tsx`, `src/features/guide/components/PlaceLink.tsx`, `core.*.json` |
| B Motore | `feat/nav-motore` | `src/features/walk/engine/`, `tools/walk-graph/`, `__tests__/walk-engine*.test.ts` |
| C Foto e schede dati | `feat/nav-foto` | `tools/guide-catalog/`, `src/features/guide/catalog/*.generated.json`, `src/features/guide/worlds/cibo/dishes.generated.json`, `__tests__/guide-catalog-*.test.ts` |
| D Curiosità | `feat/nav-curiosita` | `src/features/walk/stories/`, `tools/walk-stories/`, `__tests__/walk-stories.test.ts` |
| E Cactus | `feat/nav-cactus` | `src/features/walk/cactus/`, `assets/cactus/`, `assets/images/notification-*.png`, `tools/cactus/` |

## Ondata 2 (dopo la revisione e l'unione della 1)

| Agente | Ramo | File |
|---|---|---|
| F Filtri | `feat/nav-filtri` | schermate-elenco: `CatalogScreen`, `MuseiScreen`, `CiboScreen`, `BeachesBody`, `TripsBody`, `EventsScreen` |
| G Schede e nomi | `feat/nav-schede` | `PlaceDetailScreen`, schede-carta dei mondi, `RouteView`, rotta piatto |
| H Navigazione | `feat/nav-guida` | `src/features/walk/{screen,runtime}/`, `/cammina`, `PlaceMapScreen`, `NearestStopCard`, `RouteScreen` |
| I Intorno a me | `feat/nav-intorno` | `src/features/guide/around/`, `/guida/intorno`, `GuideTabScreen` |

## Contratti

```ts
// B — src/features/walk/engine/index.ts (funzioni pure; il tempo arriva dai fix)
interface Fix { lat: number; lng: number; accuracyM: number; at: number }   // at = epoch ms
interface WalkStop { id: string; name: string; lat: number; lng: number }
type Maneuver = 'depart'|'straight'|'slight-left'|'left'|'sharp-left'|'slight-right'|'right'|'sharp-right'|'uturn'|'arrive';
interface Step { maneuver: Maneuver; street: string | null; lat: number; lng: number; atM: number; stopIndex?: number }
interface WalkPlan { stops: WalkStop[]; path: [number, number][]; steps: Step[]; meters: number; minutes: number; stopAtM: number[] }
type PlanResult = { ok: true; plan: WalkPlan } | { ok: false; reason: 'outside' | 'unreachable' };
function isInWalkArea(p: { lat: number; lng: number }): boolean;
function planWalk(from: { lat: number; lng: number }, stops: WalkStop[]): PlanResult;   // carica il grafo da sola, una volta
type GuideEvent =
  | { type: 'turn'; phase: 'soon' | 'now'; step: Step; inM: number }
  | { type: 'stop-reached'; stopIndex: number; last: boolean }
  | { type: 'off-route' } | { type: 'rerouted' };
interface WalkState { plan: WalkPlan; progressM: number; remainingM: number; remainingMinutes: number; nextStep: Step | null; nextInM: number; stopIndex: number; offRoute: boolean; finished: boolean; lastFix: Fix | null; /* + campi interni */ }
function startWalk(plan: WalkPlan): WalkState;
function advance(state: WalkState, fix: Fix): { state: WalkState; events: GuideEvent[] };

// D — src/features/walk/stories/index.ts
interface Story extends Sourced { id: string; name: string; lat: number; lng: number; radiusM: number; placeId?: string; text: GuideText }
const STORIES: readonly Story[];
interface StoryMemory { told: string[]; lastAt: number | null }
function pickStory(o: { at: { lat: number; lng: number }; now: number; memory: StoryMemory; nextTurnInM: number | null }): Story | null;

// E — src/features/walk/cactus/index.ts
type CactusPose = 'guide' | 'story' | 'arrived' | 'lost';
const CACTUS_IMAGES: Record<CactusPose, number>;
function Cactus(p: { pose: CactusPose; size: number; testID?: string }): JSX.Element;   // decorativo, rispetta «riduci movimento»

// A — da '@/ui'
Sheet({ title, onClose, children, footer?, testID? })
FiltersButton({ count, onPress, testID? })                              // «Filtri» / «Filtri (2)»
ActiveFilters({ items: { id, label, onRemove }[], onReset, testID? })    // pillole; nulla se vuoto
FiltersSheet({ onClose, onReset, count, resultLabel, children, testID? }) // «Azzera» e «Mostra N»
FilterGroup({ title, children })                                          // un gruppo nel foglio
PhotoGallery({ photos: GalleryPhoto[], name, testID? })                   // striscia + visore a schermo intero
interface GalleryPhoto { source: ImageURISource; fullSource?: ImageURISource; credit?: { author, license, licenseUrl, sourceUrl } }
// A — src/features/guide/components/PlaceLink.tsx
PlaceLink({ id, children?, variant?, testID? })                           // nome toccabile; testo semplice se l'id non ha scheda
CurrentPlaceProvider({ id, children })                                    // dentro la scheda di `id` il suo nome non è un link

// C — stesso formato di catalog.generated.json, con `gallery: PlacePhoto[]` (0–5 oltre la copertina).
// outside.generated.json: spiagge e mete delle gite che non hanno scheda. dishes.generated.json:
// { [dishId]: { summary: GuideText, photos: PlacePhoto[], source, verifiedAt } }.
```
