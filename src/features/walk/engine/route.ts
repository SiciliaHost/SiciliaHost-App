// A* sul grafo: da un punto a metà di un arco a un altro punto a metà di un arco.
import { FLAG_BUSY, FLAG_STEPS, type Graph, type Snap } from './graph';

/** Un punto del percorso. `name` è la strada del tratto che parte da qui; `degree` > 0 solo agli incroci. */
export interface RoutePoint {
  lat: number;
  lng: number;
  x: number;
  y: number;
  name: string | null;
  degree: number;
}

// Tutti i fattori sono ≥ 1: la distanza in linea d'aria resta un'euristica ammissibile.
const cost = (flags: number): number => (flags & FLAG_STEPS ? 1.3 : flags & FLAG_BUSY ? 1.15 : 1);

interface Scratch {
  g: Float64Array;
  via: Int32Array;
  stamp: Int32Array;
  closed: Int32Array;
  generation: number;
}

const scratches = new WeakMap<Graph, Scratch>();

function scratchFor(graph: Graph): Scratch {
  let scratch = scratches.get(graph);
  if (!scratch) {
    const n = graph.nodeCount;
    scratch = { g: new Float64Array(n), via: new Int32Array(n), stamp: new Int32Array(n), closed: new Int32Array(n), generation: 0 };
    scratches.set(graph, scratch);
  }
  scratch.generation++;
  return scratch;
}

/** Coda di priorità a heap binario, con le voci superate lasciate dentro e saltate all'uscita. */
class Heap {
  private keys: number[] = [];
  private nodes: number[] = [];

  get size(): number {
    return this.keys.length;
  }

  push(key: number, node: number): void {
    let i = this.keys.length;
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (this.keys[up] <= key) break;
      this.keys[i] = this.keys[up];
      this.nodes[i] = this.nodes[up];
      i = up;
    }
    this.keys[i] = key;
    this.nodes[i] = node;
  }

  peekKey(): number {
    return this.keys[0];
  }

  pop(): number {
    const top = this.nodes[0];
    const key = this.keys.pop() as number;
    const node = this.nodes.pop() as number;
    const size = this.keys.length;
    if (size > 0) {
      let i = 0;
      for (;;) {
        let child = 2 * i + 1;
        if (child >= size) break;
        if (child + 1 < size && this.keys[child + 1] < this.keys[child]) child++;
        if (this.keys[child] >= key) break;
        this.keys[i] = this.keys[child];
        this.nodes[i] = this.nodes[child];
        i = child;
      }
      this.keys[i] = key;
      this.nodes[i] = node;
    }
    return top;
  }
}

/** Il percorso come lista di punti, oppure null se i due agganci non sono collegati. */
export function route(graph: Graph, from: Snap, to: Snap): RoutePoint[] | null {
  const { edgeA, edgeB, edgeFlags, edgeLength, nodeX, nodeY, adjacencyStart, adjacent } = graph;
  const targetX = graph.x[to.segment] + to.t * (graph.x[to.segment + 1] - graph.x[to.segment]);
  const targetY = graph.y[to.segment] + to.t * (graph.y[to.segment + 1] - graph.y[to.segment]);
  const heuristic = (node: number) => Math.hypot(nodeX[node] - targetX, nodeY[node] - targetY);

  const scratch = scratchFor(graph);
  const { g, via, stamp, closed, generation } = scratch;
  const heap = new Heap();
  // `via` è l'arco da cui si arriva; -1 per i due estremi dell'arco di partenza.
  const relax = (node: number, value: number, edge: number) => {
    if (stamp[node] === generation && g[node] <= value) return;
    stamp[node] = generation;
    g[node] = value;
    via[node] = edge;
    heap.push(value + heuristic(node), node);
  };

  const startCost = cost(edgeFlags[from.edge]);
  relax(edgeA[from.edge], from.along * startCost, -1);
  relax(edgeB[from.edge], (edgeLength[from.edge] - from.along) * startCost, -1);

  const endCost = cost(edgeFlags[to.edge]);
  // Stesso arco: la via diretta lungo l'arco è la prima candidata, da battere.
  let best = from.edge === to.edge ? Math.abs(to.along - from.along) * endCost : Infinity;
  let bestNode = -1;
  while (heap.size > 0 && heap.peekKey() < best) {
    const node = heap.pop();
    if (closed[node] === generation) continue;
    closed[node] = generation;
    if (node === edgeA[to.edge] && g[node] + to.along * endCost < best) {
      best = g[node] + to.along * endCost;
      bestNode = node;
    }
    if (node === edgeB[to.edge] && g[node] + (edgeLength[to.edge] - to.along) * endCost < best) {
      best = g[node] + (edgeLength[to.edge] - to.along) * endCost;
      bestNode = node;
    }
    for (let k = adjacencyStart[node]; k < adjacencyStart[node + 1]; k++) {
      const e = adjacent[k];
      const next = edgeA[e] === node ? edgeB[e] : edgeA[e];
      if (closed[next] !== generation) relax(next, g[node] + edgeLength[e] * cost(edgeFlags[e]), e);
    }
  }
  if (best === Infinity) return null;

  if (bestNode === -1) return collect(graph, [{ edge: from.edge, from, to }]);

  const pieces: Piece[] = [];
  let node = bestNode;
  while (via[node] !== -1) {
    const e = via[node];
    const forward = edgeB[e] === node;
    pieces.push({ edge: e, forward });
    node = forward ? edgeA[e] : edgeB[e];
  }
  pieces.reverse();
  // Un arco ad anello ha i due estremi nello stesso nodo: si sceglie il verso più corto.
  const startForward = edgeA[from.edge] === edgeB[from.edge] ? from.along > edgeLength[from.edge] / 2 : node === edgeB[from.edge];
  const endForward = edgeA[to.edge] === edgeB[to.edge] ? to.along <= edgeLength[to.edge] / 2 : bestNode === edgeA[to.edge];
  return collect(graph, [{ edge: from.edge, from, forward: startForward }, ...pieces, { edge: to.edge, to, forward: endForward }]);
}

interface Piece {
  edge: number;
  forward?: boolean;
  from?: Snap;
  to?: Snap;
}

/** Cuce i tratti di arco in una lista di punti. */
function collect(graph: Graph, pieces: Piece[]): RoutePoint[] {
  const { x, y, lat, lng, along, first, names, edgeName, edgeA, edgeB, adjacencyStart } = graph;
  const points: RoutePoint[] = [];
  const degreeOf = (node: number) => adjacencyStart[node + 1] - adjacencyStart[node];
  const snapped = (s: Snap): RoutePoint => {
    const i = s.segment;
    const mix = (values: Int32Array | Float32Array) => values[i] + s.t * (values[i + 1] - values[i]);
    return { lat: mix(lat) / 1e5, lng: mix(lng) / 1e5, x: mix(x), y: mix(y), name: null, degree: 0 };
  };
  const add = (point: RoutePoint, name: string | null) => {
    const last = points[points.length - 1];
    if (last && Math.hypot(point.x - last.x, point.y - last.y) < 0.05) {
      last.degree = Math.max(last.degree, point.degree);
      last.name = name;
      return;
    }
    if (last) last.name = name;
    points.push({ ...point });
  };

  for (const piece of pieces) {
    const e = piece.edge;
    const forward = piece.forward ?? (piece.to as Snap).along >= (piece.from as Snap).along;
    const begin = piece.from ? piece.from.along : forward ? 0 : Infinity;
    const end = piece.to ? piece.to.along : forward ? Infinity : 0;
    const name = edgeName[e] < 0 ? null : names[edgeName[e]];
    if (piece.from) add(snapped(piece.from), name);
    const lo = Math.min(begin, end);
    const hi = Math.max(begin, end);
    const count = first[e + 1] - first[e];
    for (let k = 0; k < count; k++) {
      const i = forward ? first[e] + k : first[e + 1] - 1 - k;
      const isStart = i === first[e];
      const isEnd = i === first[e + 1] - 1;
      // Agli estremi dell'arco il confronto tiene il nodo se il tratto ci arriva davvero.
      if (along[i] < lo - 0.01 || along[i] > hi + 0.01) continue;
      const degree = isStart ? degreeOf(edgeA[e]) : isEnd ? degreeOf(edgeB[e]) : 0;
      add({ lat: lat[i] / 1e5, lng: lng[i] / 1e5, x: x[i], y: y[i], name: null, degree }, name);
    }
    if (piece.to) add(snapped(piece.to), name);
  }
  return points;
}
