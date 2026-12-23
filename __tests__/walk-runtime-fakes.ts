// Le dipendenze finte del controllore della passeggiata, con un orologio comandato dal test.
import type { Fix } from '@/features/walk/engine';
import { createWalkController, type WalkController } from '@/features/walk/runtime/controller';
import type { PickStory, WalkDeps, WalkPreferences, WalkRequest } from '@/features/walk/runtime/types';
import type { Story } from '@/features/walk/stories';

import { plan, stop, trace, type Walk } from './walk-engine-helpers';

export const START = 1_000_000;

export function fakeDeps(overrides: { pickStory?: PickStory } = {}) {
  const origin = stop('teatro-massimo');
  const clock = { now: START, foreground: true };
  const location = {
    updates: false,
    here: { lat: origin.lat, lng: origin.lng, accuracyM: 5, at: START },
    requestPermission: jest.fn(async (): Promise<'granted' | 'denied' | 'blocked'> => 'granted'),
    hasPermission: jest.fn(async () => true),
    willAsk: jest.fn(async () => false),
    servicesEnabled: jest.fn(async () => true),
    current: jest.fn(async (): Promise<Fix> => location.here),
    start: jest.fn(async (_service: { title: string; body: string }): Promise<void> => {
      location.updates = true;
    }),
    stop: jest.fn(async (): Promise<void> => {
      location.updates = false;
    }),
  };
  /** Le notifiche presenti nella tendina: stesso identificatore = sostituita. */
  const shade = new Map<string, { title: string; body: string }>();
  const notifications = {
    shade,
    prepare: jest.fn(async (_channel: string, _ask: boolean) => true),
    show: jest.fn(async (id: string, title: string, body: string) => {
      shade.set(id, { title, body });
    }),
    dismiss: jest.fn(async (ids: readonly string[]) => ids.forEach((id) => shade.delete(id))),
  };
  const speech = { say: jest.fn(), stop: jest.fn() };
  /** Di base la guida è già stata usata: l'avviso sulla posizione ha i suoi test (walk-notice). */
  const stored: Partial<WalkPreferences> = { noticeAccepted: true };
  const preferences = {
    stored,
    load: jest.fn(async () => ({ ...stored })),
    save: jest.fn(async (value: WalkPreferences) => {
      Object.assign(stored, value);
    }),
  };
  const deps: WalkDeps = {
    location,
    notifications,
    speech,
    preferences,
    pickStory: overrides.pickStory ?? (() => null),
    now: () => clock.now,
    isForeground: () => clock.foreground,
    whenForeground: async () => undefined,
  };
  return { deps, clock, location, notifications, speech, preferences };
}

export const tourRequest = (kind: WalkRequest['kind'] = 'tour'): WalkRequest => ({
  kind,
  language: 'it',
  stops: kind === 'tour' ? [stop('quattro-canti'), stop('ballaro')] : [stop('quattro-canti')],
  ...(kind === 'transit-stop' ? { destination: { name: 'Mondello', lat: 38.2036, lng: 13.3236 } } : {}),
});

/** Fa camminare il controllore lungo il percorso che ha calcolato, un fix alla volta. */
export async function walkAlong(controller: WalkController, clock: { now: number }, options: Walk = {}, untilM?: number) {
  const route = controller.getSnapshot().walk!.plan;
  const fixes = trace(route.path, untilM ?? route.meters, { accuracyM: 3, ...options }, clock.now);
  for (const fix of fixes) {
    clock.now = fix.at;
    await controller.handleFixes([fix]);
  }
}

export const story = (id: string): Story => ({
  id,
  name: `Storia ${id}`,
  lat: 38.1,
  lng: 13.3,
  radiusM: 30,
  text: { it: `Testo ${id}`, en: `Text ${id}`, fr: `Texte ${id}`, pl: `Tekst ${id}` },
  source: 'https://example.org/',
  verifiedAt: '2026-12-23',
});

export function setup(overrides: { pickStory?: PickStory } = {}) {
  const fakes = fakeDeps(overrides);
  return { ...fakes, controller: createWalkController(fakes.deps) };
}

export { plan, stop };
