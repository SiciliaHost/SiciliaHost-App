// La guida passo passo su camminate simulate con rumore a seme fisso.
import { advance, startWalk, type Fix, type WalkState } from '@/features/walk/engine';
import { metersBetween } from '@/features/walk/engine/projection';

import { along, follow, plan, stop, trace, type Run } from './walk-engine-helpers';

const tour = () => plan(stop('teatro-massimo'), [stop('quattro-canti'), stop('ballaro'), stop('cattedrale')]);
const reached = (run: Run) => run.events.flatMap((e) => (e.type === 'stop-reached' ? [e.stopIndex] : []));
const count = (run: Run, type: string) => run.events.filter((e) => e.type === type).length;
const turns = (run: Run) => run.events.flatMap((e) => (e.type === 'turn' ? [{ phase: e.phase, atM: e.step.atM, inM: e.inM, at: e.at }] : []));

describe('camminata lungo il percorso', () => {
  it.each([5, 15, 30])('rumore di %i m: nessun falso fuori percorso, ogni arrivo una volta, svolte in ordine', (accuracyM) => {
    const p = tour();
    const expected = p.steps.filter((s) => s.maneuver !== 'depart' && s.maneuver !== 'arrive');
    for (let seed = 1; seed <= 6; seed++) {
      for (const memorySeconds of [0, 10]) {
        for (const everySeconds of [1, 5]) {
          const run = follow(p, trace(p.path, p.meters, { accuracyM, seed, memorySeconds, everySeconds }));
          expect(count(run, 'off-route')).toBe(0);
          expect(reached(run)).toEqual([0, 1, 2]);
          expect(run.state.finished).toBe(true);
          const said = turns(run);
          expect(said.map((t) => t.atM)).toEqual(said.map((t) => t.atM).sort((a, b) => a - b));
          // Ogni coppia svolta/fase al massimo una volta.
          expect(new Set(said.map((t) => `${t.atM}:${t.phase}`)).size).toBe(said.length);
          if (accuracyM === 5) for (const step of expected) expect(said.some((t) => t.atM === step.atM)).toBe(true);
        }
      }
    }
  });

  it('annuncia la svolta a circa 40 m e poi a circa 12 m', () => {
    const p = tour();
    const step = p.steps.find((s) => s.atM > 300 && s.maneuver !== 'arrive' && s.maneuver !== 'depart')!;
    const said = turns(follow(p, trace(p.path, p.meters, { accuracyM: 3 }))).filter((t) => t.atM === step.atM);
    expect(said.map((t) => t.phase)).toEqual(['soon', 'now']);
    expect(said[0].inM).toBeGreaterThan(30);
    expect(said[0].inM).toBeLessThanOrEqual(40);
    expect(said[1].inM).toBeLessThanOrEqual(12);
  });

  it('a metà strada dà quanto manca, la prossima indicazione e la tappa in corso', () => {
    const p = tour();
    const { state } = follow(p, trace(p.path, p.meters, { accuracyM: 3 }).slice(0, 200));
    expect(state.progressM).toBeGreaterThan(220);
    expect(state.progressM).toBeLessThan(280);
    expect(state.remainingM).toBeCloseTo(p.meters - state.progressM, 5);
    expect(state.remainingMinutes).toBe(Math.ceil(state.remainingM / 75));
    expect(state.stopIndex).toBe(0);
    expect(state.nextInM).toBeCloseTo(state.nextStep!.atM - state.progressM, 5);
  });

  it('non modifica lo stato ricevuto', () => {
    const p = tour();
    let state: WalkState = startWalk(p);
    for (const fix of trace(p.path, p.meters, { accuracyM: 15 }).slice(0, 700)) {
      const before = JSON.stringify(state);
      const next = advance(state, fix).state;
      expect(JSON.stringify(state)).toBe(before);
      state = next;
    }
  });
});

describe('segnale cattivo', () => {
  it('ignora i fix imprecisi, quelli vecchi e i salti impossibili', () => {
    const p = tour();
    const start = follow(p, trace(p.path, p.meters).slice(0, 100)).state;
    const last = start.lastFix!;
    const bad: Fix[] = [
      { ...along(p.path, 900), accuracyM: 90, at: last.at + 1000 },
      { ...along(p.path, 900), accuracyM: 5, at: last.at + 1000 },
      { ...along(p.path, 500), accuracyM: 5, at: last.at - 1000 },
    ];
    for (const fix of bad) {
      const { state, events } = advance(start, fix);
      expect(events).toEqual([]);
      expect(state.progressM).toBe(start.progressM);
      expect(state.lastFix).toBe(last);
    }
  });

  it('se i «salti» continuano coerenti, crede a loro invece di bloccarsi', () => {
    const p = tour();
    const start = follow(p, trace(p.path, p.meters).slice(0, 20)).state;
    const fixes = Array.from({ length: 8 }, (_, i) => ({ ...along(p.path, 500 + i), accuracyM: 5, at: start.lastFix!.at + 1000 * (i + 1) }));
    const run = follow(p, fixes, start);
    expect(run.state.progressM).toBeGreaterThan(450);
  });

  it('dopo due minuti senza segnale riprende da dove si è, senza annunci arretrati', () => {
    const p = tour();
    const run = follow(p, trace(p.path, p.meters, { silent: [150, 300] }));
    expect(count(run, 'off-route')).toBe(0);
    expect(reached(run)).toEqual([0, 1, 2]);
  });

  it('se il vuoto scavalca una tappa, la segnala comunque e una volta sola', () => {
    const p = tour();
    const gap: [number, number] = [p.stopAtM[0] - 120, p.stopAtM[0] + 150];
    const run = follow(p, trace(p.path, p.meters, { silent: gap }));
    expect(reached(run)).toEqual([0, 1, 2]);
    expect(count(run, 'off-route')).toBe(0);
  });
});

describe('posti lontani dalla strada', () => {
  const still = (at: { lat: number; lng: number }, from: number, seconds: number): Fix[] =>
    Array.from({ length: seconds }, (_, i) => ({ lat: at.lat, lng: at.lng, accuracyM: 5, at: from + 1000 * i }));
  /** A piedi in linea retta fra due punti, un fix al secondo. */
  const across = (a: { lat: number; lng: number }, b: { lat: number; lng: number }, from: number) => {
    const line: [number, number][] = [[a.lat, a.lng], [b.lat, b.lng]];
    return trace(line, metersBetween(a, b), { accuracyM: 3 }, from).slice(0, -30);
  };
  const point = ([lat, lng]: [number, number]) => ({ lat, lng });

  // Teatro Massimo sta a 45 m dalla strada, La Cala a 82, la chiesa di Santo Spirito a 150.
  it.each(['teatro-massimo', 'la-cala', 'santo-spirito'])('fermi a %s prima di partire: nessun fuori percorso', (id) => {
    const home = stop(id);
    const p = plan(home, [stop('cattedrale')]);
    const wait = still(home, 0, 90);
    const out = across(home, point(p.path[0]), wait[wait.length - 1].at + 1000);
    const walk = trace(p.path, p.meters, { accuracyM: 5 }, (out[out.length - 1] ?? wait[wait.length - 1]).at + 1000);
    const run = follow(p, [...wait, ...out, ...walk]);
    expect(count(run, 'off-route')).toBe(0);
    expect(reached(run)).toEqual([0]);
  });

  it.each(['teatro-massimo', 'la-cala', 'villa-malfitano'])('cinque minuti di visita a %s, tappa intermedia: nessun fuori percorso', (id) => {
    const visit = stop(id);
    const p = plan(stop('quattro-canti'), [visit, stop('cattedrale')]);
    const arrival = p.steps.find((s) => s.maneuver === 'arrive' && s.stopIndex === 0)!;
    const first = trace(p.path, p.stopAtM[0], { accuracyM: 5 }).filter((f) => f.at <= 1_000_000 + (p.stopAtM[0] / 1.25) * 1000);
    const inside = across(arrival, visit, first[first.length - 1].at + 1000);
    const stay = still(visit, inside[inside.length - 1].at + 1000, 300);
    const back = across(visit, arrival, stay[stay.length - 1].at + 1000);
    const rest = trace(p.path, p.meters, { accuracyM: 5 }, 0)
      .filter((f) => (f.at / 1000) * 1.25 > p.stopAtM[0])
      .map((f) => ({ ...f, at: f.at + back[back.length - 1].at }));
    const run = follow(p, [...first, ...inside, ...stay, ...back, ...rest]);
    expect(count(run, 'off-route')).toBe(0);
    expect(reached(run)).toEqual([0, 1]);
  });

  it('chi se ne va davvero dalla parte sbagliata viene avvisato comunque', () => {
    const home = stop('teatro-massimo');
    const p = plan(home, [stop('cattedrale')]);
    const gone = across(home, { lat: home.lat + 0.003, lng: home.lng - 0.002 }, 0);
    expect(count(follow(p, gone), 'off-route')).toBeGreaterThan(0);
  });
});

describe('percorso che ripassa sulla stessa strada', () => {
  it('andata e ritorno: non salta al ritorno prima di aver toccato la tappa', () => {
    const home = stop('teatro-massimo');
    const p = plan(home, [stop('quattro-canti'), home]);
    for (let seed = 1; seed <= 6; seed++) {
      const fixes = trace(p.path, p.meters, { accuracyM: 15, seed });
      let state = startWalk(p);
      for (const fix of fixes) {
        const result = advance(state, fix);
        state = result.state;
        if (state.stopIndex === 0) expect(state.progressM).toBeLessThanOrEqual(p.stopAtM[0]);
        for (const e of result.events) expect(e.type).not.toBe('off-route');
      }
      expect(state.finished).toBe(true);
    }
  });
});

describe('deviazione', () => {
  // Si segue la strada verso il Politeama invece di quella verso i Quattro Canti.
  const astray = () => plan(stop('teatro-massimo'), [stop('teatro-politeama')]);

  it('dice fuori percorso dopo una decina di secondi e ricalcola verso le stesse tappe', () => {
    const p = tour();
    const other = astray();
    const run = follow(p, trace(other.path, 200, { accuracyM: 8 }));
    const off = run.events.find((e) => e.type === 'off-route')!;
    expect(off).toBeDefined();
    expect(run.events.filter((e) => e.type === 'rerouted').length).toBeGreaterThanOrEqual(1);
    expect(run.state.plan.stops).toEqual(p.stops);
    expect(run.state.plan.stopAtM).toHaveLength(3);
    // Il nuovo percorso parte da dove si era.
    const [lat, lng] = run.state.plan.path[0];
    expect(metersBetween({ lat, lng }, along(other.path, 100))).toBeLessThan(150);
    // Mai più di un ricalcolo ogni 20 secondi.
    const times = run.events.filter((e) => e.type === 'rerouted').map((e) => e.at);
    for (let i = 1; i < times.length; i++) expect(times[i] - times[i - 1]).toBeGreaterThanOrEqual(20_000);
  });

  it('dopo la prima tappa il ricalcolo non rinumera le tappe', () => {
    const p = tour();
    const first = follow(p, trace(p.path, p.stopAtM[0])).state;
    expect(first.stopIndex).toBe(1);
    const away = plan(stop('quattro-canti'), [stop('vucciria')]);
    const run = follow(p, trace(away.path, 200, {}, first.lastFix!.at + 1000), first);
    expect(count(run, 'rerouted')).toBeGreaterThanOrEqual(1);
    const redone = run.state.plan;
    expect(run.state.stopIndex).toBe(1);
    expect(redone.stops).toHaveLength(3);
    expect(redone.stopAtM[0]).toBe(0);
    expect(redone.steps.filter((s) => s.maneuver === 'arrive').map((s) => s.stopIndex)).toEqual([1, 2]);
    const rest = follow(redone, trace(redone.path, redone.meters, {}, run.state.lastFix!.at + 60_000), run.state);
    expect(reached(rest)).toEqual([1, 2]);
    expect(rest.state.finished).toBe(true);
  });

  it('tornare sul percorso annulla il fuori percorso anche se non si è potuto ricalcolare', () => {
    const p = tour();
    const start = follow(p, trace(p.path, p.meters).slice(0, 100)).state;
    // Ricalcolo appena fatto: il prossimo non è ancora permesso.
    const waiting: WalkState = { ...start, internal: { ...start.internal, lastRerouteAt: start.lastFix!.at + 40_000 } };
    const here = start.lastFix!;
    const aside = Array.from({ length: 25 }, (_, i) => ({ lat: here.lat, lng: here.lng + Math.min(i + 1, 12) * 0.00009, accuracyM: 5, at: here.at + 1000 * (i + 1) }));
    const lost = follow(p, aside, waiting);
    expect(count(lost, 'off-route')).toBe(1);
    expect(count(lost, 'rerouted')).toBe(0);
    expect(lost.state.offRoute).toBe(true);
    const back = Array.from({ length: 15 }, (_, i) => ({ lat: here.lat, lng: here.lng + Math.max(0, 11 - i) * 0.00009, accuracyM: 5, at: here.at + 26_000 + 1000 * i }));
    const found = follow(p, back, lost.state);
    expect(found.state.offRoute).toBe(false);
    expect(count(found, 'off-route')).toBe(0);
  });

  it('se il ricalcolo fallisce resta fuori percorso', () => {
    const p = tour();
    const start = follow(p, trace(p.path, p.meters).slice(0, 10)).state;
    // In mare: nessuna strada vicina da cui ripartire.
    const fixes = Array.from({ length: 30 }, (_, i) => ({ lat: 38.2, lng: 13.41, accuracyM: 5, at: start.lastFix!.at + 3_600_000 + 1000 * i }));
    const run = follow(p, fixes, start);
    expect(count(run, 'rerouted')).toBe(0);
    expect(run.state.offRoute).toBe(true);
    expect(run.state.plan).toBe(p);
  });
});
