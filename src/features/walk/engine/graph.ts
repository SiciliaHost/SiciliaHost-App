// Il grafo pedonale in memoria: caricato e decodificato una volta sola, al primo percorso.
// Tutto in typed array (niente un oggetto per nodo), per reggere anche su un telefono.
import { decodeBase64 } from './base64';
import { projectOnSegment, toX, toY } from './projection';

export const FLAG_STEPS = 1;
export const FLAG_BUSY = 2;

/** Lato delle celle dell'indice spaziale, in metri. */
const CELL = 100;

interface GraphFile {
  names: string[];
  data: string;
}

export interface Graph {
  names: string[];
  nodeCount: number;
  edgeCount: number;
  edgeA: Int32Array;
  edgeB: Int32Array;
  edgeFlags: Uint8Array;
  edgeName: Int32Array;
  edgeLength: Float64Array;
  /** I punti dell'arco `e`, estremi compresi, sono quelli da `first[e]` a `first[e + 1] - 1`. */
  first: Int32Array;
  lat: Int32Array;
  lng: Int32Array;
  x: Float32Array;
  y: Float32Array;
  /** Metri dall'inizio dell'arco. */
  along: Float32Array;
  nodeX: Float32Array;
  nodeY: Float32Array;
  /** Archi di ogni nodo: `adjacent[adjacencyStart[n] .. adjacencyStart[n + 1]]`. */
  adjacencyStart: Int32Array;
  adjacent: Int32Array;
  grid: { minX: number; minY: number; cols: number; rows: number; start: Int32Array; items: Int32Array; edgeOf: Int32Array };
}

let cached: Graph | null = null;

export function loadGraph(): Graph {
  if (cached) return cached;
  // Mezzo megabyte: si legge solo quando serve un percorso.
  cached = decodeGraph(require('./walkGraph.data.json') as GraphFile);
  return cached;
}

export function decodeGraph(file: GraphFile): Graph {
  const bytes = decodeBase64(file.data);
  let at = 0;
  const unsigned = (): number => {
    let value = 0;
    let shift = 0;
    let byte: number;
    do {
      byte = bytes[at++];
      value |= (byte & 0x7f) << shift;
      shift += 7;
    } while (byte & 0x80);
    return value >>> 0;
  };
  const signed = (): number => {
    const value = unsigned();
    return value & 1 ? -((value + 1) >>> 1) : value >>> 1;
  };

  const nodeCount = unsigned();
  const edgeCount = unsigned();
  const pointCount = unsigned();
  const nodeLat = new Int32Array(nodeCount);
  const nodeLng = new Int32Array(nodeCount);
  let lat = 3_805_000;
  let lng = 1_326_000;
  for (let n = 0; n < nodeCount; n++) {
    nodeLat[n] = lat += signed();
    nodeLng[n] = lng += signed();
  }

  const edgeA = new Int32Array(edgeCount);
  const edgeB = new Int32Array(edgeCount);
  const edgeFlags = new Uint8Array(edgeCount);
  const edgeName = new Int32Array(edgeCount);
  const edgeLength = new Float64Array(edgeCount);
  const first = new Int32Array(edgeCount + 1);
  const pLat = new Int32Array(pointCount);
  const pLng = new Int32Array(pointCount);
  const x = new Float32Array(pointCount);
  const y = new Float32Array(pointCount);
  const along = new Float32Array(pointCount);
  const edgeOf = new Int32Array(pointCount);
  let point = 0;
  let a = 0;
  const push = (e: number, la: number, ln: number) => {
    pLat[point] = la;
    pLng[point] = ln;
    x[point] = toX(ln / 1e5);
    y[point] = toY(la / 1e5);
    along[point] = point === first[e] ? 0 : along[point - 1] + Math.hypot(x[point] - x[point - 1], y[point] - y[point - 1]);
    edgeOf[point] = e;
    point++;
  };
  for (let e = 0; e < edgeCount; e++) {
    a += unsigned();
    const b = a + signed();
    edgeA[e] = a;
    edgeB[e] = b;
    edgeFlags[e] = unsigned();
    edgeName[e] = unsigned() - 1;
    const inner = unsigned();
    first[e] = point;
    let la = nodeLat[a];
    let ln = nodeLng[a];
    push(e, la, ln);
    for (let i = 0; i < inner; i++) push(e, (la += signed()), (ln += signed()));
    push(e, nodeLat[b], nodeLng[b]);
    edgeLength[e] = along[point - 1];
  }
  first[edgeCount] = point;

  const nodeX = new Float32Array(nodeCount);
  const nodeY = new Float32Array(nodeCount);
  for (let n = 0; n < nodeCount; n++) {
    nodeX[n] = toX(nodeLng[n] / 1e5);
    nodeY[n] = toY(nodeLat[n] / 1e5);
  }

  const adjacencyStart = new Int32Array(nodeCount + 1);
  for (let e = 0; e < edgeCount; e++) {
    adjacencyStart[edgeA[e] + 1]++;
    adjacencyStart[edgeB[e] + 1]++;
  }
  for (let n = 0; n < nodeCount; n++) adjacencyStart[n + 1] += adjacencyStart[n];
  const fill = adjacencyStart.slice();
  const adjacent = new Int32Array(edgeCount * 2);
  for (let e = 0; e < edgeCount; e++) {
    adjacent[fill[edgeA[e]]++] = e;
    adjacent[fill[edgeB[e]]++] = e;
  }

  return {
    names: file.names,
    nodeCount,
    edgeCount,
    edgeA,
    edgeB,
    edgeFlags,
    edgeName,
    edgeLength,
    first,
    lat: pLat,
    lng: pLng,
    x,
    y,
    along,
    nodeX,
    nodeY,
    adjacencyStart,
    adjacent,
    grid: buildGrid(first, x, y, edgeOf),
  };
}

/** Indice a griglia dei segmenti (il segmento `i` va dal punto `i` al punto `i + 1` dello stesso arco). */
function buildGrid(first: Int32Array, x: Float32Array, y: Float32Array, edgeOf: Int32Array): Graph['grid'] {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < x.length; i++) {
    minX = Math.min(minX, x[i]);
    minY = Math.min(minY, y[i]);
    maxX = Math.max(maxX, x[i]);
    maxY = Math.max(maxY, y[i]);
  }
  const cols = Math.floor((maxX - minX) / CELL) + 1;
  const rows = Math.floor((maxY - minY) / CELL) + 1;
  const start = new Int32Array(cols * rows + 1);
  const each = (visit: (cell: number, segment: number) => void) => {
    for (let e = 0; e < first.length - 1; e++) {
      for (let i = first[e]; i < first[e + 1] - 1; i++) {
        const c0 = Math.floor((Math.min(x[i], x[i + 1]) - minX) / CELL);
        const c1 = Math.floor((Math.max(x[i], x[i + 1]) - minX) / CELL);
        const r0 = Math.floor((Math.min(y[i], y[i + 1]) - minY) / CELL);
        const r1 = Math.floor((Math.max(y[i], y[i + 1]) - minY) / CELL);
        for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) visit(r * cols + c, i);
      }
    }
  };
  each((cell) => start[cell + 1]++);
  for (let i = 1; i < start.length; i++) start[i] += start[i - 1];
  const fill = start.slice();
  const items = new Int32Array(start[start.length - 1]);
  each((cell, segment) => {
    items[fill[cell]++] = segment;
  });
  return { minX, minY, cols, rows, start, items, edgeOf };
}

/** Un punto agganciato a metà di un arco. */
export interface Snap {
  edge: number;
  /** Punto iniziale del segmento e frazione lungo di esso. */
  segment: number;
  t: number;
  /** Metri dall'inizio dell'arco. */
  along: number;
  /** Distanza dal punto richiesto alla strada. */
  distance: number;
}

/** Il punto di strada più vicino a (px, py), entro `maxMeters`. */
export function snap(graph: Graph, px: number, py: number, maxMeters: number): Snap | null {
  const { grid, x, y, along } = graph;
  const c0 = Math.max(0, Math.floor((px - maxMeters - grid.minX) / CELL));
  const c1 = Math.min(grid.cols - 1, Math.floor((px + maxMeters - grid.minX) / CELL));
  const r0 = Math.max(0, Math.floor((py - maxMeters - grid.minY) / CELL));
  const r1 = Math.min(grid.rows - 1, Math.floor((py + maxMeters - grid.minY) / CELL));
  let best: Snap | null = null;
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      const cell = r * grid.cols + c;
      for (let k = grid.start[cell]; k < grid.start[cell + 1]; k++) {
        const i = grid.items[k];
        const { t, d } = projectOnSegment(px, py, x[i], y[i], x[i + 1], y[i + 1]);
        if (d <= maxMeters && (!best || d < best.distance)) {
          best = { edge: grid.edgeOf[i], segment: i, t, along: along[i] + t * (along[i + 1] - along[i]), distance: d };
        }
      }
    }
  }
  return best;
}
