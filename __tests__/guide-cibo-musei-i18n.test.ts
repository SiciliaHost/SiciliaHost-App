import { DISHES, MARKETS } from '@/features/guide/worlds/cibo/data';
import { DISH_WARNINGS, DISH_WHEN } from '@/features/guide/worlds/cibo/types';
import { MUSEUM_FILTERS } from '@/features/guide/worlds/musei/logic';
import { ITINERARIES, MUSEUM_PLACES } from '@/features/guide/worlds/musei/data';
import { guideCatalogs } from '@/i18n/app/guide';
import { createTranslator } from 'use-intl';
import { getMessages } from '@/i18n/messages';

const LANGUAGES = ['it', 'en', 'fr', 'pl'] as const;
type Tree = Record<string, unknown>;
const world = (language: (typeof LANGUAGES)[number], name: 'cibo' | 'musei') => ((guideCatalogs[language] as { worlds: Record<string, Tree> }).worlds[name] ?? {}) as Tree;
const pick = (tree: Tree, path: string): unknown => path.split('.').reduce<unknown>((node, key) => (node && typeof node === 'object' ? (node as Tree)[key] : undefined), tree);
const leaves = (value: unknown, prefix = ''): string[] =>
  typeof value === 'object' && value !== null ? Object.entries(value).flatMap(([k, v]) => leaves(v, prefix ? `${prefix}.${k}` : k)) : [prefix];

describe.each(['cibo', 'musei'] as const)('testi di %s', (name) => {
  it('le quattro lingue hanno le stesse chiavi dell’italiano, tutte non vuote', () => {
    const italian = leaves(world('it', name)).sort();
    expect(italian.length).toBeGreaterThan(20);
    for (const language of LANGUAGES) {
      expect(leaves(world(language, name)).sort()).toEqual(italian);
      for (const key of italian) expect(String(pick(world(language, name), key)).trim()).not.toBe('');
    }
  });

  it('i messaggi ICU si formattano in tutte le lingue (plurali compresi)', () => {
    for (const language of LANGUAGES) {
      const t = createTranslator({ locale: language, messages: getMessages(language) as never, namespace: `app.guide.worlds.${name}` as never }) as unknown as (k: string, v?: object) => string;
      for (const key of leaves(world('it', name))) {
        const values = { dishes: 'x', distance: '1 km', time: '10:00', until: '10:00', last: '09:00', day: 'x', date: 'x', count: 3, days: 3, price: '8 €', from: '1', to: '2' };
        expect(() => t(key, values)).not.toThrow();
      }
    }
  });
});

describe('cibo: ogni piatto e ogni mercato ha i suoi testi', () => {
  it.each(LANGUAGES)('%s', (language) => {
    const cibo = world(language, 'cibo');
    for (const dish of DISHES) {
      expect(pick(cibo, `dish.${dish.id}.gloss`)).toBeTruthy();
      expect(pick(cibo, `dish.${dish.id}.what`)).toBeTruthy();
      // La nota (PAT parziale) c'è solo per la granita.
      expect(Boolean(pick(cibo, `dish.${dish.id}.note`))).toBe(dish.id === 'granita');
      for (const when of dish.when) expect(DISH_WHEN).toContain(when);
    }
    for (const market of MARKETS) expect(pick(cibo, `markets.about.${market.id}`)).toBeTruthy();
    for (const warning of DISH_WARNINGS) expect(pick(cibo, `dishes.warning.${warning}`)).toBeTruthy();
    for (const when of DISH_WHEN) expect(pick(cibo, `dishes.when.${when}`)).toBeTruthy();
  });

  it('le chiavi dei piatti nel catalogo sono tutte piatti veri', () => {
    expect(Object.keys(pick(world('it', 'cibo'), 'dish') as Tree).sort()).toEqual(DISHES.map((d) => d.id).sort());
  });

  it('nessun testo promette «senza glutine» o «vegano» (solo avvertenze)', () => {
    for (const language of LANGUAGES) {
      const text = leaves(world(language, 'cibo')).map((key) => String(pick(world(language, 'cibo'), key))).join('\n').toLowerCase();
      expect(text).not.toMatch(/senza glutine|gluten[- ]free|sans gluten|bez glutenu|vegano|vegan|végétalien|wegańsk/);
    }
  });
});

describe('musei: ogni luogo ha i suoi testi e i flag coincidono', () => {
  it.each(LANGUAGES)('%s', (language) => {
    const musei = world(language, 'musei');
    for (const place of MUSEUM_PLACES) {
      expect(pick(musei, `places.${place.id}.summary`)).toBeTruthy();
      expect(Boolean(pick(musei, `places.${place.id}.hoursNote`))).toBe(Boolean(place.hoursNote));
      expect(Boolean(pick(musei, `places.${place.id}.priceNote`))).toBe(Boolean(place.priceNote));
      for (const area of place.areas ?? []) expect(pick(musei, `places.${place.id}.areas.${area.id}`)).toBeTruthy();
    }
    for (const filter of MUSEUM_FILTERS) expect(pick(musei, `filters.${filter}`)).toBeTruthy();
    for (const itinerary of ITINERARIES) {
      expect(pick(musei, `itinerary.${itinerary.id}.title`)).toBeTruthy();
      expect(pick(musei, `itinerary.${itinerary.id}.description`)).toBeTruthy();
    }
  });

  it('i luoghi nel catalogo sono tutti luoghi veri', () => {
    expect(Object.keys(pick(world('it', 'musei'), 'places') as Tree).sort()).toEqual(MUSEUM_PLACES.map((p) => p.id).sort());
  });
});
