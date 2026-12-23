import catalog from '@/features/guide/catalog/catalog.generated.json';
import { distanceKm } from '@/features/guide/geo';
import { STORIES, pickStory, type Story, type StoryMemory } from '@/features/walk/stories';
import { STORY_GAP_MS, pickFrom } from '@/features/walk/stories/pick';

const LANGS = ['it', 'en', 'fr', 'pl'] as const;
const raw = catalog as unknown as { places?: { id: string }[] } & { id: string }[];
const placeIds = new Set((raw.places ?? raw).map((p) => p.id));
const metres = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => distanceKm(a, b) * 1000;

describe('dati delle storie', () => {
  it('sono fra 70 e 100, con id unici', () => {
    expect(STORIES.length).toBeGreaterThanOrEqual(70);
    expect(STORIES.length).toBeLessThanOrEqual(100);
    expect(new Set(STORIES.map((s) => s.id)).size).toBe(STORIES.length);
  });

  it('hanno quattro testi diversi, non vuoti, di al massimo 260 caratteri, che non iniziano col nome', () => {
    for (const s of STORIES) {
      const texts = LANGS.map((l) => s.text[l]);
      expect([s.id, new Set(texts).size]).toEqual([s.id, 4]);
      for (const t of texts) {
        expect([s.id, t.trim().length > 0 && t.length <= 260]).toEqual([s.id, true]);
        expect([s.id, t.toLowerCase().startsWith(s.name.toLowerCase())]).toEqual([s.id, false]);
      }
    }
  });

  it('citano una fonte https e la data di verifica', () => {
    for (const s of STORIES) {
      expect(s.source).toMatch(/^https:\/\//);
      expect(s.verifiedAt).toBe('2026-12-23');
    }
  });

  it('stanno nel riquadro del centro, con raggio fra 25 e 60 m', () => {
    for (const s of STORIES) {
      expect([s.id, s.lat >= 38.095 && s.lat <= 38.145 && s.lng >= 13.33 && s.lng <= 13.385]).toEqual([s.id, true]);
      expect([s.id, s.radiusM >= 25 && s.radiusM <= 60]).toEqual([s.id, true]);
    }
  });

  it('rimandano solo a luoghi del catalogo, al massimo una ventina', () => {
    const linked = STORIES.filter((s) => s.placeId !== undefined);
    expect(linked.length).toBeLessThanOrEqual(20);
    for (const s of linked) expect([s.id, placeIds.has(s.placeId as string)]).toEqual([s.id, true]);
  });

  it('non sono ammucchiate: almeno 20 m fra una e l’altra', () => {
    const close: string[] = [];
    STORIES.forEach((a, i) => STORIES.slice(i + 1).forEach((b) => {
      if (metres(a, b) < 20) close.push(`${a.id} / ${b.id}`);
    }));
    expect(close).toEqual([]);
  });
});

describe('pickStory', () => {
  const at = { lat: 38.115, lng: 13.362 };
  // 0,0001 gradi di latitudine sono circa 11 m
  const story = (id: string, north: number, extra: Partial<Story> = {}): Story => ({
    id, name: id, lat: at.lat + north * 0.0001, lng: at.lng, radiusM: 40,
    text: { it: 'a', en: 'b', fr: 'c', pl: 'd' }, source: 'https://example.org', verifiedAt: '2026-12-23', ...extra,
  });
  const fresh: StoryMemory = { told: [], lastAt: null };
  const now = 1_000_000;
  const pick = (stories: Story[], o: Partial<Parameters<typeof pickFrom>[1]> = {}) =>
    pickFrom(stories, { at, now, memory: fresh, nextTurnInM: null, ...o })?.id ?? null;

  it('sceglie la più vicina entro il suo raggio', () => {
    expect(pick([story('lontana', 3), story('vicina', 1)])).toBe('vicina');
  });

  it('tace fuori dal raggio di ciascuna', () => {
    expect(pick([story('a', 5)])).toBeNull();
    expect(pick([story('a', 5, { radiusM: 60 })])).toBe('a');
  });

  it('non ripete una storia già raccontata', () => {
    expect(pick([story('a', 1), story('b', 2)], { memory: { told: ['a'], lastAt: null } })).toBe('b');
  });

  it('aspetta almeno tre minuti dall’ultima', () => {
    const s = [story('a', 1)];
    expect(pick(s, { memory: { told: [], lastAt: now - STORY_GAP_MS + 1 } })).toBeNull();
    expect(pick(s, { memory: { told: [], lastAt: now - STORY_GAP_MS } })).toBe('a');
  });

  it('non parla se la svolta è a meno di 40 m', () => {
    const s = [story('a', 1)];
    expect(pick(s, { nextTurnInM: 39 })).toBeNull();
    expect(pick(s, { nextTurnInM: 40 })).toBe('a');
  });

  it('nello stesso punto preferisce il luogo fuori catalogo', () => {
    expect(pick([story('catalogo', 1, { placeId: 'cattedrale' }), story('minore', 1)])).toBe('minore');
  });

  it('usa le storie vere', () => {
    const first = STORIES[0];
    expect(pickStory({ at: first, now, memory: fresh, nextTurnInM: null })?.id).toBe(first.id);
  });
});
