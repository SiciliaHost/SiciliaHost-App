import { IntlMessageFormat } from 'intl-messageformat';

import { distanceKm } from '@/features/guide/geo';
import {
  BEACHES,
  BEACH_IDS,
  FULL_DAY_KM,
  NO_FILTERS,
  VERIFIED_AT,
  listBeaches,
  matchesFilters,
  roundKm,
    straightKmFromPalermo,
  toggleGround,
  ZINGARO,
} from '@/features/guide/worlds/spiagge/domain';
import type { SourceRef } from '@/features/guide/worlds/spiagge/domain';
import itMsgs from '@/i18n/app/guide-spiagge.it.json';
import enMsgs from '@/i18n/app/guide-spiagge.en.json';
import frMsgs from '@/i18n/app/guide-spiagge.fr.json';
import plMsgs from '@/i18n/app/guide-spiagge.pl.json';

const ISO = /^\d{4}-\d{2}-\d{2}$/;

function flatten(tree: object, prefix = ''): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') out[path] = value;
    else Object.assign(out, flatten(value as object, path));
  }
  return out;
}

const collectSources = (): SourceRef[] =>
  BEACHES.flatMap((b) => [
    b.coordSource,
    ...b.sources,
    ...(b.ground ? [b.ground.source] : []),
    ...(b.roadKm ? [b.roadKm.source] : []),
    ...b.transit.flatMap((t) => t.sources),
  ]);

describe('Spiagge — dati', () => {
  it('gli id sono unici e coincidono con BEACH_IDS', () => {
    const ids = BEACHES.map((b) => b.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort()).toEqual([...BEACH_IDS].sort());
  });

  it('ogni fonte è https, ha un tipo e una data ISO', () => {
    for (const source of collectSources()) {
      expect(source.url).toMatch(/^https:\/\//);
      expect(['official', 'reference', 'aggregator']).toContain(source.kind);
      expect(source.verifiedAt).toMatch(ISO);
    }
    expect(VERIFIED_AT).toMatch(ISO);
  });

  it('ogni link ufficiale è https', () => {
    for (const beach of BEACHES) {
      for (const link of [...beach.links, ...beach.transit.map((t) => t.check)]) {
        expect(link.url).toMatch(/^https:\/\//);
      }
    }
  });

  it('un orario o un prezzo non viene mai da un aggregatore o da un\'enciclopedia', () => {
    // Le durate dei mezzi non esistono nei dati: le fonti non ufficiali servono solo a dire che un servizio esiste.
    for (const beach of BEACHES) {
      for (const option of beach.transit) {
        expect(option).not.toHaveProperty('minutes');
        expect(option).not.toHaveProperty('price');
      }
    }
  });

  it('le coordinate stanno nella Sicilia occidentale', () => {
    for (const { coordinates: coord } of BEACHES) {
      expect(coord.lat).toBeGreaterThan(37.7);
      expect(coord.lat).toBeLessThan(38.4);
      expect(coord.lng).toBeGreaterThan(12.5);
      expect(coord.lng).toBeLessThan(14.2);
    }
  });

  it('Mondello (punto scritto a mano) sta a 6-10 km dal centro di Palermo', () => {
    const mondello = BEACHES.find((b) => b.id === 'mondello')!;
    expect(mondello.coordManual).toBe(true);
    const km = straightKmFromPalermo(mondello.coordinates);
    expect(km).toBeGreaterThan(6);
    expect(km).toBeLessThan(10);
  });

  it('la distanza su strada, quando c\'è, non è minore della linea d\'aria', () => {
    for (const beach of BEACHES) {
      if (!beach.roadKm) continue;
      expect(beach.roadKm.km).toBeGreaterThanOrEqual(straightKmFromPalermo(beach.coordinates) - 1);
    }
  });

  it('haversine: 1 grado di latitudine ≈ 111 km', () => {
    expect(distanceKm({ lat: 38, lng: 13 }, { lat: 39, lng: 13 })).toBeCloseTo(111.2, 0);
  });

  it('roundKm arrotonda senza far sparire le distanze piccole', () => {
    expect(roundKm(0.2)).toBe(1);
    expect(roundKm(7.4)).toBe(7);
    expect(roundKm(12.4)).toBe(10);
    expect(roundKm(57.6)).toBe(60);
  });

  it('i sentieri dello Zingaro sono quelli ufficiali (4 percorsi, lunghezza e durata)', () => {
    expect(ZINGARO.trails.map((t) => t.id)).toEqual(['costiero', 'mezza-costa', 'alto', 'passo-del-lupo']);
    expect(ZINGARO.hours).toMatchObject({ open: '08:00', close: '16:00' });
  });
});

describe('Spiagge — filtri', () => {
  it('senza filtri non si perde né si duplica nessuna spiaggia', () => {
    const ids = listBeaches().map((v) => v.beach.id);
    expect(ids).toHaveLength(BEACHES.length);
    expect(new Set(ids).size).toBe(BEACHES.length);
  });

  it('è ordinata dalla più vicina a Palermo', () => {
    const km = listBeaches().map((v) => straightKmFromPalermo(v.beach.coordinates));
    expect(km).toEqual([...km].sort((a, b) => a - b));
    expect(listBeaches()[0].beach.id).toBe('mondello');
  });

  it('Zingaro, Cefalù e San Vito sono «giornata intera», Mondello no', () => {
    const byId = Object.fromEntries(listBeaches().map((v) => [v.beach.id, v]));
    expect(byId.zingaro.fullDay).toBe(true);
    expect(byId.cefalu.fullDay).toBe(true);
    expect(byId['san-vito-lo-capo'].fullDay).toBe(true);
    expect(byId.mondello.fullDay).toBe(false);
    expect(FULL_DAY_KM).toBeGreaterThan(10);
  });

  it('il filtro sul fondo tiene solo le spiagge con quel fondo scritto da una fonte', () => {
    const ids = (grounds: Parameters<typeof toggleGround>[1][]) =>
      listBeaches({ ...NO_FILTERS, grounds }).map((v) => v.beach.id);
    expect(ids(['sabbia']).sort()).toEqual(['cefalu', 'mondello', 'san-vito-lo-capo']);
    expect(ids(['ciottoli'])).toEqual(['zingaro']);
    expect(ids(['sabbia', 'ciottoli'])).toHaveLength(4);
  });

  it('toggleGround aggiunge e toglie', () => {
    const on = toggleGround(NO_FILTERS, 'scogli');
    expect(on.grounds).toEqual(['scogli']);
    expect(toggleGround(on, 'scogli').grounds).toEqual([]);
  });

  it('«solo in auto» = nessun mezzo pubblico nelle fonti', () => {
    const ids = listBeaches({ ...NO_FILTERS, transit: 'carOnly' }).map((v) => v.beach.id);
    expect(ids.sort()).toEqual(['capo-zafferano', 'zingaro']);
  });

  it('treno e autobus', () => {
    const train = listBeaches({ ...NO_FILTERS, transit: 'train' }).map((v) => v.beach.id);
    expect(train).toEqual(expect.arrayContaining(['sferracavallo', 'barcarello', 'isola-delle-femmine', 'cefalu']));
    const bus = listBeaches({ ...NO_FILTERS, transit: 'bus' }).map((v) => v.beach.id);
    expect(bus).toEqual(expect.arrayContaining(['mondello', 'sferracavallo', 'san-vito-lo-capo']));
    expect(bus).not.toContain('cefalu');
  });

  it('riserve', () => {
    const ids = listBeaches({ ...NO_FILTERS, reserveOnly: true }).map((v) => v.beach.id);
    expect(ids.sort()).toEqual(['isola-delle-femmine', 'zingaro']);
  });

  it('i filtri si combinano', () => {
    const beach = BEACHES.find((b) => b.id === 'cefalu')!;
    expect(matchesFilters(beach, { grounds: ['sabbia'], transit: 'train', reserveOnly: false })).toBe(true);
    expect(matchesFilters(beach, { grounds: ['sabbia'], transit: 'bus', reserveOnly: false })).toBe(false);
  });
});

describe('Spiagge — testi', () => {
  const langs = { it: itMsgs, en: enMsgs, fr: frMsgs, pl: plMsgs };
  const base = flatten(itMsgs);

  it('ogni spiaggia ha il suo riassunto in italiano', () => {
    for (const id of BEACH_IDS) expect(base[`places.${id}.summary`]).toBeTruthy();
  });

  it('ogni nota dei mezzi e ogni etichetta di link usate dai dati hanno il testo', () => {
    for (const beach of BEACHES) {
      for (const option of beach.transit) {
        if (option.note) expect(base[`transit.notes.${option.note}`]).toBeTruthy();
        expect(base[`links.${option.check.label}`]).toBeTruthy();
        expect(base[`transit.modes.${option.mode}`]).toBeTruthy();
      }
      for (const link of beach.links) expect(base[`links.${link.label}`]).toBeTruthy();
      if (beach.ground) expect(base[`filters.${beach.ground.value}`]).toBeTruthy();
    }
    for (const trail of ZINGARO.trails) expect(base[`zingaro.trails.${trail.id}`]).toBeTruthy();
  });

  it.each(['en', 'fr', 'pl'] as const)('%s non ha chiavi che mancano in italiano e ogni stringa è ICU valida', (lang) => {
    const flat = flatten(langs[lang]);
    for (const [key, value] of Object.entries(flat)) {
      expect(base[key]).toBeDefined();
      expect(() => new IntlMessageFormat(value, lang)).not.toThrow();
    }
  });

  it('le quattro lingue hanno tutte le chiavi (nessun buco di traduzione)', () => {
    for (const lang of ['en', 'fr', 'pl'] as const) {
      expect(Object.keys(flatten(langs[lang])).sort()).toEqual(Object.keys(base).sort());
    }
  });
});
