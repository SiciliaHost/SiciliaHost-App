import { IntlMessageFormat } from 'intl-messageformat';

import { distanceKm } from '@/features/guide/geo';
import { beachById, straightKmFromPalermo, type SourceRef } from '@/features/guide/worlds/spiagge/domain';
import {
  DAY_PARTS,
  ITINERARIES,
  TRIPS,
  TRIP_IDS,
  itinerariesOf,
  listTrips,
  resolveItineraries,
  tripById,
} from '@/features/guide/worlds/gite/domain';
import itMsgs from '@/i18n/app/guide-gite.it.json';
import enMsgs from '@/i18n/app/guide-gite.en.json';
import frMsgs from '@/i18n/app/guide-gite.fr.json';
import plMsgs from '@/i18n/app/guide-gite.pl.json';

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

const sourcesOf = (): SourceRef[] =>
  TRIPS.flatMap((t) => [
    t.coordSource,
    ...t.sources,
    ...(t.roadKm ? [t.roadKm.source] : []),
    ...t.timings.map((x) => x.source),
    ...t.transit.flatMap((x) => x.sources),
  ]);

describe('Gite — dati', () => {
  it('gli id sono unici e coincidono con TRIP_IDS', () => {
    const ids = TRIPS.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort()).toEqual([...TRIP_IDS].sort());
  });

  it('ogni fonte è https con tipo e data ISO', () => {
    for (const s of sourcesOf()) {
      expect(s.url).toMatch(/^https:\/\//);
      expect(['official', 'reference', 'aggregator']).toContain(s.kind);
      expect(s.verifiedAt).toMatch(ISO);
    }
  });

  it('ogni link ufficiale è https e ogni gita ha almeno un link o una fonte', () => {
    for (const trip of TRIPS) {
      for (const link of [...trip.links, ...trip.transit.map((t) => t.check)]) expect(link.url).toMatch(/^https:\/\//);
      expect(trip.links.length + trip.sources.length).toBeGreaterThan(0);
    }
  });

  it('«Sito ufficiale» è solo del gestore: mai un portale o un ente che non gestisce il luogo', () => {
    const hosts = TRIPS.flatMap((t) => t.links.filter((l) => l.label === 'site').map((l) => l.url));
    for (const url of hosts) expect(url).not.toMatch(/italia.it|turismo.comune|wikipedia|rome2rio|omio/);
  });

  it('il tempo «che serve» è dichiarato consiglio, mai un dato di fonte', () => {
    for (const trip of TRIPS) expect(trip.commitment.basis).toBe('consiglio');
  });

  it('le durate che ci sono vengono da fonti ufficiali', () => {
    for (const trip of TRIPS) for (const timing of trip.timings) expect(timing.source.kind).toBe('official');
  });

  it('i mezzi non portano durate né orari inventati', () => {
    for (const trip of TRIPS) {
      for (const option of trip.transit) {
        expect(option).not.toHaveProperty('minutes');
        expect(option).not.toHaveProperty('departures');
      }
    }
  });

  it('le coordinate stanno nella Sicilia occidentale e la distanza su strada non è minore della linea d\'aria', () => {
    for (const trip of TRIPS) {
      expect(trip.coordinates.lat).toBeGreaterThan(37.5);
      expect(trip.coordinates.lat).toBeLessThan(38.4);
      expect(trip.coordinates.lng).toBeGreaterThan(12.3);
      expect(trip.coordinates.lng).toBeLessThan(14.2);
      if (trip.roadKm) expect(trip.roadKm.km).toBeGreaterThanOrEqual(straightKmFromPalermo(trip.coordinates) - 1);
    }
    expect(tripById('trapani-saline')!.coordManual).toBe(true);
  });

  it('le spiagge collegate esistono', () => {
    for (const trip of TRIPS) if (trip.beachId) expect(beachById(trip.beachId)).toBeDefined();
  });

  it('la funivia di Erice dura 10 minuti (funiviaerice.it)', () => {
    const erice = tripById('erice')!;
    expect(erice.timings).toEqual([expect.objectContaining({ key: 'cableCar', minutes: 10 })]);
  });
});

describe('Gite — itinerari e filtri', () => {
  it('ogni tappa esiste e le parti del giorno sono valide', () => {
    for (const it of ITINERARIES) {
      expect(it.stops.length).toBeGreaterThan(0);
      for (const stop of it.stops) {
        expect(DAY_PARTS).toContain(stop.part);
        expect(stop.kind === 'trip' ? tripById(stop.id) : beachById(stop.id)).toBeDefined();
      }
    }
    for (const resolved of resolveItineraries()) {
      expect(resolved.stops.length).toBe(ITINERARIES.find((i) => i.id === resolved.id)!.stops.length);
    }
  });

  it('una giornata non ha tappe a più di 90 km in linea d\'aria l\'una dall\'altra', () => {
    for (const resolved of resolveItineraries()) {
      expect(resolved.legKm).toBeLessThanOrEqual(90);
    }
    const ovest = resolveItineraries().find((i) => i.id === 'ovest')!;
    expect(ovest.legKm).toBeGreaterThan(0);
    expect(distanceKm({ lat: 38, lng: 13 }, { lat: 38, lng: 13 })).toBe(0);
  });

  it('una giornata «intera» è l\'unica tappa, e mattina/pomeriggio vengono in coppia', () => {
    for (const it of ITINERARIES) {
      const whole = it.stops.filter((s) => s.part === 'giornata');
      if (whole.length) expect(it.stops).toHaveLength(1);
      else expect(it.stops.map((s) => s.part)).toEqual(['mattina', 'pomeriggio']);
    }
  });

  it('listTrips: nessuna gita persa o duplicata, dalla più vicina', () => {
    const all = listTrips();
    expect(all).toHaveLength(TRIPS.length);
    expect(all[0].trip.id).toBe('monreale');
    const km = all.map((v) => straightKmFromPalermo(v.trip.coordinates));
    expect(km).toEqual([...km].sort((a, b) => a - b));
  });

  it('filtri per tema e durata', () => {
    expect(listTrips({ commitment: 'half' }).map((v) => v.trip.id).sort()).toEqual(['bagheria', 'monreale', 'segesta']);
    expect(listTrips({ theme: 'archeologia' }).map((v) => v.trip.id)).toEqual(['segesta']);
    expect(listTrips({ theme: 'mare', commitment: 'full' }).map((v) => v.trip.id)).toContain('cefalu');
  });

  it('itinerariesOf trova le giornate che comprendono una gita', () => {
    expect(itinerariesOf('bagheria').map((i) => i.id).sort()).toEqual(['monrealeBagheria', 'villeEMare']);
    expect(itinerariesOf('corleone')).toHaveLength(1);
  });
});

describe('Gite — testi', () => {
  const langs = { it: itMsgs, en: enMsgs, fr: frMsgs, pl: plMsgs };
  const base = flatten(itMsgs);

  it('ogni gita ha riassunto e voci «cosa vedere» in italiano', () => {
    for (const trip of TRIPS) {
      expect(base[`places.${trip.id}.summary`]).toBeTruthy();
      for (const key of trip.see) expect(base[`places.${trip.id}.see.${key}`]).toBeTruthy();
      for (const timing of trip.timings) expect(base[`timings.${timing.key}`]).toBeTruthy();
      for (const option of trip.transit) {
        if (option.note) expect(base[`transit.notes.${option.note}`]).toBeTruthy();
        expect(base[`transit.modes.${option.mode}`]).toBeTruthy();
      }
      for (const link of trip.links) expect(base[`links.${link.label}`]).toBeTruthy();
      for (const theme of trip.themes) expect(base[`filters.themes.${theme}`]).toBeTruthy();
    }
  });

  it('ogni itinerario ha titolo e testo', () => {
    for (const itinerary of ITINERARIES) {
      expect(base[`itineraries.${itinerary.id}.title`]).toBeTruthy();
      expect(base[`itineraries.${itinerary.id}.text`]).toBeTruthy();
    }
  });

  it.each(['en', 'fr', 'pl'] as const)('%s: stesse chiavi dell\'italiano e ICU valida', (lang) => {
    const flat = flatten(langs[lang]);
    expect(Object.keys(flat).sort()).toEqual(Object.keys(base).sort());
    for (const value of Object.values(flat)) expect(() => new IntlMessageFormat(value, lang)).not.toThrow();
  });
});
