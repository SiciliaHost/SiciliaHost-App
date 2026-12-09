// Percorsi suggeriti e «La tua giornata»: piano dei tempi, composizione, salvataggio solo sul telefono.
import AsyncStorage from '@react-native-async-storage/async-storage';

import { CATALOG, catalogPlace } from '@/features/guide/catalog';
import type { CatalogPlace } from '@/features/guide/catalog/types';
import { LONG_WALK_MINUTES } from '@/features/guide/catalog/walking';
import { ROUTES, routeById, routesWithPlace } from '@/features/guide/routes';
import type { GuideRoute } from '@/features/guide/routes/model';
import { planRoute } from '@/features/guide/routes/plan';
import { MY_DAY_KEY, clearSavedDay, loadSavedDay, parseSavedDay, saveDay } from '@/features/guide/routes/storage';
import { atRome, canVisit, composeDay, LUNCH_FROM, LUNCH_UNTIL, WIZARD_INTERESTS, type WizardAnswers } from '@/features/guide/routes/wizard';

const LANGS = ['it', 'en', 'fr', 'pl'] as const;
const get = (id: string): CatalogPlace => {
  const found = catalogPlace(id);
  if (!found) throw new Error(`manca ${id}`);
  return found;
};

describe('percorsi suggeriti', () => {
  it('sono nove, con id unici e testi in quattro lingue', () => {
    expect(ROUTES).toHaveLength(9);
    expect(new Set(ROUTES.map((r) => r.id)).size).toBe(9);
    for (const route of ROUTES) {
      expect(route.kind).toBe('suggested');
      for (const lang of LANGS) {
        expect(route.title[lang].trim()).not.toBe('');
        expect(route.lead[lang].trim().length).toBeGreaterThan(30);
      }
      expect(route.stops.length).toBeGreaterThanOrEqual(4);
      expect(route.stops.length).toBeLessThanOrEqual(7);
      for (const stop of route.stops) {
        for (const lang of LANGS) if (stop.note) expect(stop.note[lang].trim()).not.toBe('');
      }
    }
  });

  it('i testi dei percorsi non portano cifre di orari o prezzi', () => {
    for (const route of ROUTES) {
      for (const lang of LANGS) {
        expect(route.lead[lang]).not.toMatch(/\d{1,2}[:.]\d{2}|€|euro/i);
        for (const stop of route.stops) if (stop.note) expect(stop.note[lang]).not.toMatch(/\d{1,2}[:.]\d{2}|€|euro/i);
      }
    }
  });

  it('ogni tappa esiste nel catalogo e il piano ha tratte, tempi e chilometri coerenti', () => {
    for (const route of ROUTES) {
      const plan = planRoute(route, catalogPlace);
      expect(plan.stops).toHaveLength(route.stops.length);
      expect(plan.stops[0].leg).toBeNull();
      expect(plan.stops.slice(1).every((s) => s.leg !== null)).toBe(true);
      expect(plan.totalMinutes).toBe(plan.walkMinutes + plan.stayMinutes);
      expect(plan.km).toBeGreaterThan(0.3);
      // Un percorso «a piedi» non ha tratte assurde, salvo quelle segnalate come lunghe.
      for (const stop of plan.stops) {
        if (stop.leg && stop.leg.minutes > LONG_WALK_MINUTES) expect(stop.longLeg).toBe(true);
      }
    }
  });

  it('i percorsi del centro restano a piedi: nessuna tratta lunga, tranne «Il mare» (Mondello con il bus)', () => {
    for (const route of ROUTES) {
      const plan = planRoute(route, catalogPlace);
      const long = plan.stops.filter((s) => s.longLeg).map((s) => s.place.id);
      if (route.id === 'mare') expect(long).toEqual(['mondello']);
      else expect(`${route.id}:${long.join(',')}`).toBe(`${route.id}:`);
    }
  });

  it('senza orario di partenza non inventa orari di arrivo', () => {
    const plan = planRoute(ROUTES[0], catalogPlace);
    expect(plan.stops.every((s) => s.arrive === undefined && s.depart === undefined)).toBe(true);
  });

  it('con partenza alle 09:00 calcola arrivo e partenza di ogni tappa', () => {
    const route: GuideRoute = { ...ROUTES[1], kind: 'custom', startMinutes: 9 * 60, day: '2026-12-01' };
    const plan = planRoute(route, catalogPlace);
    expect(plan.stops[0].arrive).toBe('09:00');
    for (const stop of plan.stops) expect(stop.depart).toMatch(/^\d{2}:\d{2}$/);
    expect(plan.stops[1].arrive! > plan.stops[0].depart!).toBe(true);
  });

  it('cerca per id e dice in quali percorsi compare un luogo', () => {
    expect(routeById('barocco')?.id).toBe('barocco');
    expect(routeById('inesistente')).toBeUndefined();
    expect(routesWithPlace('quattro-canti').map((r) => r.id)).toEqual(expect.arrayContaining(['barocco', 'cassaro']));
  });
});

const baseAnswers = (extra: Partial<WizardAnswers> = {}): WizardAnswers => ({
  interests: ['arabNorman', 'churches'],
  pace: 'balanced',
  startMinutes: 9 * 60,
  durationMinutes: 300,
  lunch: false,
  day: '2026-12-01',
  ...extra,
});

describe('«La tua giornata»', () => {
  it('atRome dà l’istante giusto, anche attorno al cambio d’ora', () => {
    expect(atRome('2026-12-01', 9 * 60).toISOString()).toBe('2026-12-01T08:00:00.000Z');
    expect(atRome('2026-07-01', 9 * 60).toISOString()).toBe('2026-07-01T07:00:00.000Z');
    expect(atRome('2026-03-29', 12 * 60).toISOString()).toBe('2026-03-29T10:00:00.000Z');
  });

  it('senza interessi non compone niente e lo dice', () => {
    const result = composeDay(baseAnswers({ interests: [] }), CATALOG);
    expect(result.route.stops).toEqual([]);
    expect(result.warnings).toContain('noMatches');
  });

  it('con interessi compone tappe uniche, nel tempo dato e nel numero del ritmo', () => {
    const result = composeDay(baseAnswers(), CATALOG);
    const ids = result.route.stops.map((s) => s.placeId);
    expect(ids.length).toBeGreaterThanOrEqual(2);
    expect(ids.length).toBeLessThanOrEqual(6);
    expect(new Set(ids).size).toBe(ids.length);
    expect(result.route.kind).toBe('custom');
    expect(result.route.startMinutes).toBe(9 * 60);
    const plan = planRoute(result.route, catalogPlace);
    expect(plan.totalMinutes).toBeLessThanOrEqual(300 + 15);
    for (const stop of ids) expect(catalogPlace(stop)).toBeDefined();
  });

  it('il ritmo rilassato ha meno tappe di quello intenso', () => {
    const relaxed = composeDay(baseAnswers({ pace: 'relaxed', durationMinutes: 480, interests: [...WIZARD_INTERESTS] }), CATALOG);
    const intense = composeDay(baseAnswers({ pace: 'intense', durationMinutes: 480, interests: [...WIZARD_INTERESTS] }), CATALOG);
    expect(relaxed.route.stops.length).toBeLessThanOrEqual(4);
    expect(intense.route.stops.length).toBeGreaterThan(relaxed.route.stops.length);
  });

  it('parte da una tappa vicina al punto di partenza e le tratte non superano il limite del ritmo', () => {
    const result = composeDay(baseAnswers({ pace: 'relaxed', from: get('zisa').coordinates, interests: ['arabNorman'] }), CATALOG);
    expect(result.route.stops[0].placeId).toBe('zisa');
    const plan = planRoute(result.route, catalogPlace);
    for (const stop of plan.stops.slice(1)) expect(stop.leg!.minutes).toBeLessThanOrEqual(20);
  });

  it('ogni luogo con orari verificati è aperto per tutta la sosta, a ogni ora di partenza', () => {
    for (const startMinutes of [9 * 60, 10 * 60, 14 * 60, 17 * 60]) {
      for (const day of ['2026-12-01', '2026-12-06', '2026-12-07']) {
        const result = composeDay(baseAnswers({ startMinutes, day, interests: [...WIZARD_INTERESTS], durationMinutes: 480 }), CATALOG);
        const plan = planRoute(result.route, catalogPlace);
        for (const stop of plan.stops) {
          const [h, m] = stop.arrive!.split(':').map(Number);
          expect(`${day} ${stop.place.id}: ${canVisit(stop.place, day, h * 60 + m, Math.max(10, stop.stayMinutes - 5))}`).toMatch(/true$/);
        }
      }
    }
  });

  it('di sera i mercati del mattino non entrano; i luoghi del mare solo con «panorama»', () => {
    const evening = composeDay(baseAnswers({ startMinutes: 17 * 60, durationMinutes: 180, interests: ['markets', 'history'] }), CATALOG);
    expect(evening.route.stops.map((s) => get(s.placeId).tags.includes('morning') && get(s.placeId).category === 'market')).not.toContain(true);
    const noSea = composeDay(baseAnswers({ interests: [...WIZARD_INTERESTS].filter((i) => i !== 'panorama'), durationMinutes: 480, pace: 'intense' }), CATALOG);
    expect(noSea.route.stops.map((s) => s.placeId)).not.toContain('mondello');
  });

  it('il pranzo di cibo di strada è una sola tappa, dentro la finestra 12:00–14:30', () => {
    const result = composeDay(baseAnswers({ lunch: true, durationMinutes: 480, interests: ['arabNorman', 'churches', 'markets'] }), CATALOG);
    const lunches = result.route.stops.filter((s) => s.lunch);
    expect(lunches).toHaveLength(1);
    const plan = planRoute(result.route, catalogPlace);
    const lunch = plan.stops.find((s) => s.stop.lunch)!;
    const [h, m] = lunch.arrive!.split(':').map(Number);
    expect(h * 60 + m).toBeGreaterThanOrEqual(LUNCH_FROM - 15);
    expect(h * 60 + m).toBeLessThanOrEqual(LUNCH_UNTIL);
    expect(['food', 'market']).toContain(lunch.place.category);
  });

  it('se il pranzo non entra nella giornata lo dice, senza fingere', () => {
    const result = composeDay(baseAnswers({ lunch: true, startMinutes: 17 * 60, durationMinutes: 180 }), CATALOG);
    expect(result.route.stops.some((s) => s.lunch)).toBe(false);
    expect(result.warnings).toContain('noLunch');
  });

  it('è deterministica: stesse risposte, stesso percorso', () => {
    expect(composeDay(baseAnswers(), CATALOG)).toEqual(composeDay(baseAnswers(), CATALOG));
  });
});

describe('salvataggio sul telefono', () => {
  const saved = () => {
    const answers = baseAnswers();
    return { answers, route: composeDay(answers, CATALOG).route, savedAt: '2026-12-01T09:00:00.000Z' };
  };

  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('salva, rilegge e cancella', async () => {
    expect(await loadSavedDay()).toBeNull();
    const day = saved();
    await saveDay(day);
    expect(await AsyncStorage.getItem(MY_DAY_KEY)).toContain('"kind":"custom"');
    expect(await loadSavedDay()).toEqual(day);
    await clearSavedDay();
    expect(await loadSavedDay()).toBeNull();
  });

  it('ignora un salvataggio rovinato o di un’altra forma', () => {
    expect(parseSavedDay(null)).toBeNull();
    expect(parseSavedDay('non json')).toBeNull();
    expect(parseSavedDay('{}')).toBeNull();
    expect(parseSavedDay(JSON.stringify({ ...saved(), answers: { ...saved().answers, pace: 'folle' } }))).toBeNull();
    expect(parseSavedDay(JSON.stringify({ ...saved(), answers: { ...saved().answers, startMinutes: 123 } }))).toBeNull();
    expect(parseSavedDay(JSON.stringify({ ...saved(), route: { ...saved().route, kind: 'suggested' } }))).toBeNull();
  });

  it('scarta gli interessi sconosciuti ma tiene il resto', () => {
    const day = saved();
    const parsed = parseSavedDay(JSON.stringify({ ...day, answers: { ...day.answers, interests: ['arabNorman', 'sconosciuto'] } }));
    expect(parsed?.answers.interests).toEqual(['arabNorman']);
  });

  it('nel salvataggio non c’è nulla di personale: solo risposte, id di luoghi e una data', () => {
    const text = JSON.stringify(saved());
    expect(text).not.toMatch(/@|token|uid|email|nome/i);
  });
});
