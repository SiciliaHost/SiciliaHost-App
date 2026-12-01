import { DISH_BY_ID, DISHES, FOOD_WALK, MARKET_BY_ID, MARKETS } from '@/features/guide/worlds/cibo/data';
import { filterDishes, marketStatus, planWalk, seasonalHighlight } from '@/features/guide/worlds/cibo/logic';
import { DISH_WARNINGS } from '@/features/guide/worlds/cibo/types';

const at = (iso: string) => new Date(iso);

describe('mercati', () => {
  it('ogni mercato ha fonte del Comune, coordinate di Wikidata dentro Palermo e piatti che esistono', () => {
    expect(new Set(MARKETS.map((m) => m.id)).size).toBe(4);
    for (const market of MARKETS) {
      expect(market.source).toMatch(/^https:\/\/turismo\.comune\.palermo\.it\/palermo-welcome-luogo-dettaglio\.php\?tp=68&det=24&id=2(79|80|81|82)$/);
      expect(market.verifiedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(market.coordinatesSource).toMatch(/^https:\/\/www\.wikidata\.org\/wiki\/Q\d+$/);
      expect(market.coordinates.lat).toBeGreaterThan(38.08);
      expect(market.coordinates.lat).toBeLessThan(38.19);
      expect(market.coordinates.lng).toBeGreaterThan(13.3);
      expect(market.coordinates.lng).toBeLessThan(13.41);
      for (const id of market.dishes) expect(DISH_BY_ID[id]).toBeDefined();
    }
  });

  it('solo Ballarò ha un «aperto ora»: lun–sab 7:30–20:00', () => {
    const ballaro = MARKET_BY_ID.ballaro;
    expect(marketStatus(ballaro, at('2026-12-01T07:29:00+01:00')).state).toBe('closed');
    expect(marketStatus(ballaro, at('2026-12-01T07:30:00+01:00'))).toEqual({ state: 'open', until: '20:00' });
    expect(marketStatus(ballaro, at('2026-12-05T19:59:00+01:00')).state).toBe('open');
    expect(marketStatus(ballaro, at('2026-12-05T20:00:00+01:00'))).toMatchObject({ state: 'closed', next: { weekday: 'mon' } });
  });

  it('nei giorni di festa del Comune Ballarò non dice «aperto»', () => {
    for (const day of ['2026-12-25', '2027-01-01', '2026-08-15']) {
      expect(marketStatus(MARKET_BY_ID.ballaro, at(`${day}T11:00:00+0${day === '2026-08-15' ? 2 : 1}:00`))).toEqual({ state: 'holiday' });
    }
    // Il giorno dopo l'orario è quello normale.
    expect(marketStatus(MARKET_BY_ID.ballaro, at('2026-12-26T11:00:00+01:00')).state).toBe('open');
  });

  it('di domenica Ballarò è «di solito la mattina», senza ora di chiusura inventata', () => {
    expect(marketStatus(MARKET_BY_ID.ballaro, at('2026-12-06T15:00:00+01:00'))).toEqual({ state: 'usually', parts: ['morning'] });
  });

  it('gli altri mercati dicono solo «di solito»', () => {
    for (const id of ['vucciria', 'capo', 'borgo-vecchio']) {
      expect(marketStatus(MARKET_BY_ID[id], at('2026-12-01T10:00:00+01:00')).state).toBe('usually');
      expect(marketStatus(MARKET_BY_ID[id], at('2026-12-06T03:00:00+01:00')).state).toBe('usually');
    }
    expect(marketStatus(MARKET_BY_ID['borgo-vecchio'], at('2026-12-01T10:00:00+01:00'))).toEqual({ state: 'usually', parts: ['morning'] });
    expect(marketStatus(MARKET_BY_ID.capo, at('2026-12-01T10:00:00+01:00'))).toEqual({ state: 'usually', parts: ['morning', 'afternoon'] });
  });
});

describe('piatti', () => {
  it('ogni piatto ha fonte https con data e avvertenze note', () => {
    expect(new Set(DISHES.map((d) => d.id)).size).toBe(DISHES.length);
    for (const dish of DISHES) {
      expect(dish.sources.length).toBeGreaterThan(0);
      for (const s of dish.sources) {
        expect(s.source).toMatch(/^https:\/\//);
        expect(s.verifiedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
      for (const w of [...dish.warnings, ...dish.variantWarnings]) expect(DISH_WARNINGS).toContain(w);
      // Mai la stessa avvertenza due volte.
      expect(new Set([...dish.warnings, ...dish.variantWarnings]).size).toBe(dish.warnings.length + dish.variantWarnings.length);
    }
  });

  it('le frattaglie sono segnalate dove le fonti le citano', () => {
    const offal = DISHES.filter((d) => d.warnings.includes('offal')).map((d) => d.id).sort();
    expect(offal).toEqual(['frittola', 'pani-ca-meusa', 'quarume', 'stigghiola']);
  });

  it('PAT solo dove l’elenco o la voce lo dicono direttamente', () => {
    expect(DISHES.filter((d) => d.pat).map((d) => d.id).sort()).toEqual(['arancina', 'cannolo', 'cassata', 'granita', 'iris', 'sfincione']);
    // Pani câ meusa e frittola: nessuna pretesa.
    expect(DISH_BY_ID['pani-ca-meusa'].pat).toBe(false);
    expect(DISH_BY_ID.frittola.pat).toBe(false);
  });

  it('i filtri dei piatti', () => {
    expect(filterDishes('all')).toHaveLength(DISHES.length);
    expect(filterDishes('sweet').every((d) => d.kind === 'sweet')).toBe(true);
    expect(filterDishes('street').map((d) => d.id)).toEqual(expect.arrayContaining(['arancina', 'sfincione']));
  });

  it('Santa Lucia: dal 1° al 13 dicembre si segnalano arancine e panelle, poi più', () => {
    expect(seasonalHighlight(at('2026-12-01T10:00:00+01:00'))).toEqual({ event: 'santaLucia', dishes: ['arancina', 'panelle'], daysLeft: 12 });
    expect(seasonalHighlight(at('2026-12-13T10:00:00+01:00'))?.daysLeft).toBe(0);
    expect(seasonalHighlight(at('2026-12-14T10:00:00+01:00'))).toBeNull();
    expect(seasonalHighlight(at('2026-11-30T10:00:00+01:00'))).toBeNull();
  });
});

describe('percorso a piedi', () => {
  it('Capo, Vucciria, Ballarò: pochi chilometri in linea d’aria, piatti dai mercati stessi', () => {
    const { legs, totalKm } = planWalk(at('2026-12-01T10:00:00+01:00'));
    expect(legs.map((l) => l.market.id)).toEqual(['capo', 'vucciria', 'ballaro']);
    expect(totalKm).toBeGreaterThan(0.8);
    expect(totalKm).toBeLessThan(3);
    for (const stop of FOOD_WALK) {
      for (const dish of stop.dishes) expect(MARKET_BY_ID[stop.market].dishes).toContain(dish);
    }
  });
});
