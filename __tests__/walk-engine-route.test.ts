// Percorsi sui dati veri: il grafo incluso nell'app e i luoghi del catalogo.
import { isInWalkArea, planWalk } from '@/features/walk/engine';
import { decodeBase64 } from '@/features/walk/engine/base64';
import { loadGraph, snap } from '@/features/walk/engine/graph';
import { metersBetween, toX, toY } from '@/features/walk/engine/projection';

import { PLACES, plan, stop } from './walk-engine-helpers';

describe('decodifica base64 senza atob né Buffer', () => {
  it('dà gli stessi byte di Buffer, con e senza riempimento', () => {
    for (let length = 0; length < 40; length++) {
      const bytes = Uint8Array.from({ length }, (_, i) => (i * 97 + length * 13) % 256);
      expect(decodeBase64(Buffer.from(bytes).toString('base64'))).toEqual(bytes);
    }
  });
});

describe('nomi dei marciapiedi', () => {
  // Punti di due way di OSM: un marciapiede senza nome di via Maqueda e un attraversamento.
  const SIDEWALK = { lat: 38.116315, lng: 13.36101 };
  const CROSSING = { lat: 38.118568, lng: 13.357124 };
  const streetAt = (lat: number, lng: number) => {
    const graph = loadGraph();
    const found = snap(graph, toX(lng), toY(lat), 3)!;
    const name = graph.edgeName[found.edge];
    return { name: name < 0 ? null : graph.names[name], flags: graph.edgeFlags[found.edge] };
  };

  it('chi va dal Teatro Massimo ai Quattro Canti sente nominare via Maqueda', () => {
    const p = plan(stop('teatro-massimo'), [stop('quattro-canti')]);
    expect(p.steps.map((s) => s.street)).toContain('Via Maqueda');
  });

  it('un marciapiede di via Maqueda ha il nome della via', () => {
    expect(streetAt(SIDEWALK.lat, SIDEWALK.lng).name).toBe('Via Maqueda');
  });

  it('gli attraversamenti restano senza nome', () => {
    const crossing = streetAt(CROSSING.lat, CROSSING.lng);
    expect(crossing.flags & 4).toBe(4);
    expect(crossing.name).toBeNull();
  });
});

describe('percorsi', () => {
  it('fra decine di coppie di luoghi del catalogo trova una strada ragionevole', () => {
    let pairs = 0;
    const odd: string[] = [];
    for (let i = 0; i < PLACES.length; i++) {
      for (const k of [3, 11, 29]) {
        const a = PLACES[i];
        const b = PLACES[(i + k) % PLACES.length];
        const air = metersBetween(a.coordinates, b.coordinates);
        if (air < 150 || air > 5000) continue;
        pairs++;
        const result = planWalk(a.coordinates, [stop(b.id)]);
        const ratio = result.ok ? result.plan.meters / air : 0;
        // Il limite alto copre le salite a Monte Pellegrino; sotto 0,85 l'aggancio avrebbe tagliato troppo.
        if (ratio < 0.85 || ratio > 2.1) odd.push(`${a.id} → ${b.id}: ${result.ok ? ratio.toFixed(2) : result.reason}`);
      }
    }
    expect(pairs).toBeGreaterThan(100);
    expect(odd).toEqual([]);
  });

  it('dal Teatro Massimo ai Quattro Canti e a Ballarò ha poche indicazioni e strade vere', () => {
    const p = plan(stop('teatro-massimo'), [stop('quattro-canti'), stop('ballaro')]);
    expect(p.steps.map((s) => [s.maneuver, s.street])).toEqual([
      ['depart', null],
      ['right', 'Via Maqueda'],
      ['arrive', null],
      ['depart', 'Via Maqueda'],
      ['right', "Via Dell' Università"],
      ['arrive', null],
    ]);
    expect(p.meters).toBeGreaterThan(1000);
    expect(p.meters).toBeLessThan(1500);
    expect(p.minutes).toBe(Math.ceil(p.meters / 75));
  });

  it('il piano è coerente: passi in ordine, tappe crescenti, linea lunga quanto dichiarato', () => {
    const p = plan(stop('teatro-politeama'), [stop('vucciria'), stop('cattedrale'), stop('ballaro')]);
    expect(p.steps.map((s) => s.atM)).toEqual(p.steps.map((s) => s.atM).sort((a, b) => a - b));
    expect(p.stopAtM).toHaveLength(3);
    expect(p.stopAtM[2]).toBeCloseTo(p.meters, 3);
    expect(p.steps.filter((s) => s.maneuver === 'arrive').map((s) => s.stopIndex)).toEqual([0, 1, 2]);
    let length = 0;
    for (let i = 1; i < p.path.length; i++) {
      length += metersBetween({ lat: p.path[i - 1][0], lng: p.path[i - 1][1] }, { lat: p.path[i][0], lng: p.path[i][1] });
    }
    expect(length).toBeCloseTo(p.meters, -1);
  });

  it('regge partenza sulla tappa, tappe ripetute e due punti sullo stesso tratto di strada', () => {
    const here = stop('quattro-canti');
    expect(plan(here, [here]).meters).toBe(0);
    const twice = plan(stop('teatro-massimo'), [here, here]);
    expect(twice.stopAtM[0]).toBe(twice.stopAtM[1]);
    const near = plan({ lat: here.lat + 0.0002, lng: here.lng - 0.00013 }, [here]);
    expect(near.meters).toBeLessThan(80);
  });

  it('distingue fuori dal riquadro da irraggiungibile', () => {
    const cefalu = { id: 'x', name: 'Cefalù', lat: 38.039, lng: 14.023 };
    expect(isInWalkArea(cefalu)).toBe(false);
    expect(planWalk(cefalu, [stop('cattedrale')])).toEqual({ ok: false, reason: 'outside' });
    expect(planWalk(stop('cattedrale'), [cefalu])).toEqual({ ok: false, reason: 'outside' });
    // In mezzo al mare, dentro il riquadro: nessuna strada entro 250 m.
    expect(planWalk({ lat: 38.2, lng: 13.41 }, [stop('cattedrale')])).toEqual({ ok: false, reason: 'unreachable' });
    expect(planWalk(stop('cattedrale'), [])).toEqual({ ok: false, reason: 'unreachable' });
  });
});
