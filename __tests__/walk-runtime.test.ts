// Il controllore della passeggiata: avvio, guida su un percorso vero, tutti i modi di finire,
// notifiche solo in background, voce, curiosità, privacy. Fix finti, orologio finto.
import { catalogPlace } from '@/features/guide/catalog/data';
import { ROUTES } from '@/features/guide/routes/data';
import { planRoute } from '@/features/guide/routes/plan';
import { WIZARD_DURATIONS } from '@/features/guide/routes/wizard';
import { IDLE_LIMIT_MS, TOTAL_LIMIT_MS, TOUR_IDLE_LIMIT_MS, TOUR_TOTAL_LIMIT_MS } from '@/features/walk/runtime/controller';
import { walkableStops } from '@/features/walk/runtime/stops';
import { pickStory, STORIES } from '@/features/walk/stories';

import { setup, START, stop, story, tourRequest, walkAlong } from './walk-runtime-fakes';
import { trace } from './walk-engine-helpers';

jest.setTimeout(30_000);

const started = async (kind: 'place' | 'transit-stop' | 'tour' = 'tour', overrides = {}) => {
  const all = setup(overrides);
  await expect(all.controller.start(tourRequest(kind))).resolves.toEqual({ ok: true });
  return all;
};

/** Tutto spento, comunque sia finita. */
const expectOff = (all: ReturnType<typeof setup>) => {
  expect(all.location.updates).toBe(false);
  expect(all.speech.stop).toHaveBeenCalled();
  expect(all.controller.getSnapshot().walk).toBeNull();
  expect(all.controller.getSnapshot().position).toBeNull();
  expect([...all.notifications.shade.keys()].filter((id) => id !== 'walk-end')).toEqual([]);
};

describe('avvio', () => {
  it('chiede i permessi, avvisa il sistema e parte con il testo del servizio nella lingua', async () => {
    const all = await started();
    const state = all.controller.getSnapshot();
    expect(state.status).toBe('walking');
    expect(state.target?.id).toBe('ballaro');
    expect(state.busStop).toBeNull();
    expect(all.notifications.prepare).toHaveBeenCalledWith('Guida a piedi', true);
    expect(all.location.start).toHaveBeenCalledTimes(1);
    expect(all.location.start).toHaveBeenCalledWith({ title: 'Guida a piedi attiva', body: expect.stringContaining('Tocca per aprire') });
  });

  it.each(['denied', 'blocked'] as const)('permesso %s: non parte nulla', async (permission) => {
    const all = setup();
    all.location.requestPermission.mockResolvedValue(permission);
    await expect(all.controller.start(tourRequest())).resolves.toEqual({ ok: false, reason: permission });
    expect(all.location.start).not.toHaveBeenCalled();
    expect(all.notifications.prepare).not.toHaveBeenCalled();
    expect(all.controller.getSnapshot().status).toBe('idle');
  });

  it('meta fuori dalla zona: nessuna richiesta di permesso', async () => {
    const all = setup();
    await expect(all.controller.start({ kind: 'place', language: 'it', stops: [{ id: 'x', name: 'Cefalù', lat: 38.04, lng: 14.02 }] })).resolves.toEqual({ ok: false, reason: 'outside' });
    expect(all.location.requestPermission).not.toHaveBeenCalled();
  });

  it.each([
    ['services-off', (all: ReturnType<typeof setup>) => all.location.servicesEnabled.mockResolvedValue(false)],
    ['no-position', (all: ReturnType<typeof setup>) => all.location.current.mockRejectedValue(new Error('x'))],
    ['outside', (all: ReturnType<typeof setup>) => (all.location.here = { lat: 41.9, lng: 12.5, accuracyM: 5, at: START })],
    ['failed', (all: ReturnType<typeof setup>) => all.location.start.mockRejectedValue(new Error('x'))],
  ] as const)('%s: non parte e non resta nulla di acceso', async (reason, arrange) => {
    const all = setup();
    arrange(all);
    await expect(all.controller.start(tourRequest())).resolves.toEqual({ ok: false, reason });
    expect(all.location.updates).toBe(false);
    expect(all.controller.getSnapshot().status).toBe('idle');
  });

  it('notifiche negate: la guida parte lo stesso, senza notifiche', async () => {
    const all = setup();
    all.notifications.prepare.mockResolvedValue(false);
    await all.controller.start(tourRequest());
    all.clock.foreground = false;
    await walkAlong(all.controller, all.clock);
    expect(all.controller.getSnapshot()).toMatchObject({ status: 'ended', endReason: 'arrived', notificationsDenied: true });
    expect(all.notifications.show).not.toHaveBeenCalled();
  });

  it('notifiche: il permesso si chiede e il rifiuto si dice solo alla prima passeggiata, anche dopo un riavvio', async () => {
    const all = setup();
    all.notifications.prepare.mockResolvedValue(false);
    await all.controller.start(tourRequest());
    expect(all.controller.getSnapshot()).toMatchObject({ notificationsDenied: true, notificationsNotice: true });
    await all.controller.start(tourRequest());
    expect(all.controller.getSnapshot()).toMatchObject({ notificationsDenied: true, notificationsNotice: false });
    const again = setup();
    Object.assign(again.preferences.stored, all.preferences.stored);
    again.notifications.prepare.mockResolvedValue(false);
    await again.controller.start(tourRequest());
    expect(again.controller.getSnapshot().notificationsNotice).toBe(false);
    expect([...all.notifications.prepare.mock.calls, ...again.notifications.prepare.mock.calls].map(([, ask]) => ask)).toEqual([true, false, false]);
  });

  it('una nuova passeggiata chiude la precedente: un solo servizio', async () => {
    const all = await started();
    await all.controller.start(tourRequest('place'));
    expect(all.location.stop).toHaveBeenCalledTimes(1);
    expect(all.location.start).toHaveBeenCalledTimes(2);
    expect(all.location.updates).toBe(true);
    expect(all.controller.getSnapshot().kind).toBe('place');
  });

  it('«Termina» mentre l’avvio è in corso non lascia aggiornamenti accesi', async () => {
    const all = setup();
    let release: () => void = () => undefined;
    all.location.start.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          release = () => {
            all.location.updates = true;
            resolve();
          };
        })
    );
    const starting = all.controller.start(tourRequest());
    while (all.location.start.mock.calls.length === 0) await new Promise((resolve) => setImmediate(resolve));
    const ending = all.controller.end();
    release();
    await expect(starting).resolves.toEqual({ ok: false, reason: 'cancelled' });
    await ending;
    expect(all.location.updates).toBe(false);
    expect(all.controller.getSnapshot().status).toBe('idle');
  });
});

describe('fin dove si va a piedi', () => {
  it('si ferma prima della prima tratta troppo lunga o fuori zona', () => {
    const [start, near] = [stop('teatro-massimo'), stop('quattro-canti')];
    const far = { id: 'mondello', name: 'Mondello', lat: 38.2036, lng: 13.3236 };
    expect(walkableStops(start, [near, far, stop('ballaro')])).toEqual({ walk: [near], next: far });
    expect(walkableStops(start, [far])).toEqual({ walk: [], next: far });
  });

  it('la guida arriva all’ultima tappa raggiungibile e ricorda quella da raggiungere col mezzo', async () => {
    const all = setup();
    const far = { id: 'mondello', name: 'Mondello', lat: 38.2036, lng: 13.3236 };
    await all.controller.start({ kind: 'tour', language: 'it', stops: [stop('quattro-canti'), far] });
    all.clock.foreground = false;
    await walkAlong(all.controller, all.clock);
    expect(all.controller.getSnapshot()).toMatchObject({ endReason: 'arrived', busStop: far });
    expect(all.notifications.shade.get('walk-end')!.body).toContain('Mondello');
  });

  it('tutto troppo lontano: non parte', async () => {
    const all = setup();
    await expect(all.controller.start({ kind: 'place', language: 'it', stops: [{ id: 'm', name: 'Mondello', lat: 38.2036, lng: 13.3236 }] })).resolves.toEqual({ ok: false, reason: 'too-far' });
  });
});

describe('camminata simulata lungo un percorso vero', () => {
  it('in background avvisa di svolte e tappe, sostituendo la svolta precedente, e finisce spegnendo tutto', async () => {
    const all = await started();
    all.clock.foreground = false;
    await walkAlong(all.controller, all.clock);
    expect(all.controller.getSnapshot()).toMatchObject({ status: 'ended', endReason: 'arrived', departuresFor: null });
    expectOff(all);
    const ids = all.notifications.show.mock.calls.map(([id]) => id);
    expect(ids.filter((id) => id === 'walk-turn').length).toBeGreaterThan(2);
    expect(ids.filter((id) => id === 'walk-stop')).toHaveLength(1);
    expect(ids.filter((id) => id === 'walk-end')).toHaveLength(1);
    expect(all.notifications.show.mock.calls.some(([id, title]) => id === 'walk-turn' && /^Fra \d+ metri /.test(title))).toBe(true);
    expect([...all.notifications.shade.keys()]).toEqual(['walk-end']);
  });

  it('ad app aperta nessuna notifica', async () => {
    const all = await started();
    await walkAlong(all.controller, all.clock);
    expect(all.controller.getSnapshot().endReason).toBe('arrived');
    expect(all.notifications.show).not.toHaveBeenCalled();
    expect(all.speech.say).not.toHaveBeenCalled();
  });

  it('con la voce accesa dice le svolte, e la scelta si ricorda', async () => {
    const all = await started();
    all.controller.setVoice(true);
    await walkAlong(all.controller, all.clock);
    const said = all.speech.say.mock.calls.map(([text]) => text as string);
    expect(said.some((text) => /Fra \d+ metri (gira|tieni|svolta|prosegui)/.test(text))).toBe(true);
    expect(said.at(-1)).toContain('Sei arrivato');
    expect(all.speech.say.mock.calls.every(([, language]) => language === 'it')).toBe(true);
    expect(all.preferences.stored.voice).toBe(true);
    const again = setup();
    again.preferences.stored.voice = true;
    await again.controller.start(tourRequest());
    expect(again.controller.getSnapshot().voice).toBe(true);
  });

  it('fuori percorso: un avviso solo con il ricalcolo', async () => {
    const all = await started();
    all.clock.foreground = false;
    await walkAlong(all.controller, all.clock, {}, 100);
    const { position } = all.controller.getSnapshot();
    for (let i = 1; i <= 40; i++) {
      all.clock.now += 1000;
      await all.controller.handleFixes([{ lat: position!.lat, lng: position!.lng + i * 1.4 * 0.0000114, accuracyM: 3, at: all.clock.now }]);
    }
    expect(all.notifications.shade.get('walk-route')?.title).toBe('Fuori percorso: nuovo tragitto');
    expect(all.notifications.show.mock.calls.filter(([id]) => id === 'walk-route').length).toBeLessThanOrEqual(2);
  });

  it('il ritorno in primo piano toglie le notifiche di strada', async () => {
    const all = await started();
    all.clock.foreground = false;
    await walkAlong(all.controller, all.clock, {}, 400);
    expect(all.notifications.shade.size).toBeGreaterThan(0);
    all.clock.foreground = true;
    await all.controller.foreground();
    expect(all.notifications.shade.size).toBe(0);
  });

  it('alla fermata tiene la meta per aprire le partenze', async () => {
    const all = await started('transit-stop');
    all.clock.foreground = false;
    await walkAlong(all.controller, all.clock);
    expect(all.controller.getSnapshot().departuresFor).toMatchObject({ name: 'Mondello' });
    expect(all.notifications.shade.get('walk-end')!.body).toBe('Tocca per vedere le prossime partenze');
    all.controller.consumeDepartures();
    expect(all.controller.getSnapshot().departuresFor).toBeNull();
  });
});

describe('fine', () => {
  it('«Termina»', async () => {
    const all = await started();
    all.clock.foreground = false;
    await walkAlong(all.controller, all.clock, {}, 400);
    await all.controller.end();
    expect(all.controller.getSnapshot()).toMatchObject({ status: 'ended', endReason: 'stopped', departuresFor: null });
    expectOff(all);
    expect(all.notifications.shade.size).toBe(0);
  });

  it('30 minuti senza spostamenti, anche se i fix continuano', async () => {
    const all = await started('place');
    const here = all.location.here;
    for (let minute = 1; minute <= 30; minute++) {
      all.clock.now = START + minute * 60_000;
      await all.controller.handleFixes([{ ...here, at: all.clock.now }]);
    }
    expect(minutesOf(IDLE_LIMIT_MS)).toBe(30);
    expect(all.controller.getSnapshot().endReason).toBe('idle');
    expectOff(all);
  });

  it('30 minuti di solo segnale debole', async () => {
    const all = await started('place');
    all.clock.now += IDLE_LIMIT_MS;
    await all.controller.handleFixes([{ ...all.location.here, accuracyM: 500, at: all.clock.now }]);
    expect(all.controller.getSnapshot().endReason).toBe('idle');
    expectOff(all);
  });

  it('in un tour una visita lunga non chiude la guida: si aspetta 2 ore', async () => {
    const all = await started();
    all.clock.now += TOUR_IDLE_LIMIT_MS - 1;
    await all.controller.handleFixes([{ ...all.location.here, at: all.clock.now }]);
    expect(all.controller.getSnapshot().status).toBe('walking');
    all.clock.now += 1;
    await all.controller.handleFixes([{ ...all.location.here, at: all.clock.now }]);
    expect(all.controller.getSnapshot().endReason).toBe('idle');
    expectOff(all);
  });

  it.each(['idle', 'timeout'] as const)('se si chiude da sola (%s) lo dice, col telefono in tasca', async (reason) => {
    const all = await started('place');
    all.controller.setVoice(true);
    all.clock.foreground = false;
    all.clock.now += reason === 'idle' ? IDLE_LIMIT_MS : TOTAL_LIMIT_MS;
    await all.controller.handleFixes([{ ...all.location.here, at: all.clock.now }]);
    expect(all.controller.getSnapshot().endReason).toBe(reason);
    expect(all.notifications.shade.get('walk-end')?.title).toMatch(/^Guida chiusa/);
    expect(all.speech.say).toHaveBeenLastCalledWith(expect.stringMatching(/^Guida chiusa/), 'it');
    expectOff(all);
  });

  it('un tour regge la giornata più lunga che l’app propone', async () => {
    const longest = Math.max(...WIZARD_DURATIONS, ...ROUTES.map((route) => planRoute(route, catalogPlace).totalMinutes));
    expect(minutesOf(TOUR_TOTAL_LIMIT_MS)).toBeGreaterThan(longest + 60);
    const all = await started('tour');
    all.clock.now = START + TOTAL_LIMIT_MS;
    await all.controller.handleFixes([{ lat: 38.1175, lng: 13.3601, accuracyM: 5, at: all.clock.now }]);
    expect(all.controller.getSnapshot().status).toBe('walking');
  });

  it('durante una visita il GPS che balla non riempie il telefono di avvisi', async () => {
    const all = await started('tour');
    all.clock.foreground = false;
    const first = all.controller.getSnapshot().walk!.plan.stops[0];
    for (const fix of trace(all.controller.getSnapshot().walk!.plan.path, 5_000, { accuracyM: 3 }, all.clock.now)) {
      all.clock.now = fix.at;
      await all.controller.handleFixes([fix]);
      if (all.controller.getSnapshot().walk?.stopIndex === 1) break;
    }
    expect(all.notifications.shade.has('walk-stop')).toBe(true);
    all.notifications.show.mockClear();
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let second = 0; second < 3600; second += 5) {
      all.clock.now += 5000;
      const angle = random() * 2 * Math.PI;
      const meters = Math.sqrt(random()) * 100;
      await all.controller.handleFixes([{ lat: first.lat + (meters * Math.sin(angle)) / 111_320, lng: first.lng + (meters * Math.cos(angle)) / 87_600, accuracyM: 20, at: all.clock.now }]);
    }
    expect(all.controller.getSnapshot().status).toBe('walking');
    expect(all.notifications.show.mock.calls.filter(([id]) => id === 'walk-route')).toEqual([]);
    expect(all.notifications.show.mock.calls.length).toBeLessThan(12);
  });

  it('4 ore, anche continuando a muoversi', async () => {
    const all = await started('place');
    all.clock.now = START + TOTAL_LIMIT_MS;
    await all.controller.handleFixes([{ lat: 38.1175, lng: 13.3601, accuracyM: 5, at: all.clock.now }]);
    expect(all.controller.getSnapshot().endReason).toBe('timeout');
    expectOff(all);
  });

  it('senza fix il limite scatta al controllo della schermata', async () => {
    const all = await started('place');
    all.clock.now += IDLE_LIMIT_MS;
    await all.controller.check();
    expect(all.controller.getSnapshot().endReason).toBe('idle');
    expectOff(all);
  });

  it('un fix in ritardo dopo la fine spegne e basta', async () => {
    const all = await started();
    await all.controller.end();
    all.location.updates = true;
    await all.controller.handleFixes([all.location.here]);
    expect(all.location.updates).toBe(false);
    expect(all.controller.getSnapshot().status).toBe('ended');
  });

  it('senza passeggiata in memoria (app riavviata dal sistema) il task spegne e basta', async () => {
    const all = setup();
    all.location.updates = true;
    await all.controller.handleFixes([all.location.here]);
    expect(all.location.updates).toBe(false);
    expect(all.notifications.show).not.toHaveBeenCalled();
    expect(all.location.start).not.toHaveBeenCalled();
  });
});

const minutesOf = (ms: number) => ms / 60_000;

describe('a metà strada', () => {
  it('posizione spenta, poi riaccesa: lo dice e registra di nuovo gli aggiornamenti', async () => {
    const all = await started();
    all.location.servicesEnabled.mockResolvedValue(false);
    await all.controller.check();
    expect(all.controller.getSnapshot().location).toBe('off');
    all.location.servicesEnabled.mockResolvedValue(true);
    await all.controller.check();
    expect(all.controller.getSnapshot().location).toBe('ok');
    expect(all.location.start).toHaveBeenCalledTimes(2);
  });

  it('permesso tolto', async () => {
    const all = await started();
    all.location.hasPermission.mockResolvedValue(false);
    await all.controller.check();
    expect(all.controller.getSnapshot().location).toBe('denied');
  });

  it('un GPS che non dichiara l’errore vale come segnale debole', async () => {
    const all = await started();
    await all.controller.handleFixes([{ ...all.location.here, accuracyM: Infinity, at: START + 1000 }]);
    expect(all.controller.getSnapshot().signal).toBe('weak');
  });
});

describe('curiosità', () => {
  const teller = () => {
    let count = 0;
    return jest.fn(({ memory, now }: { memory: { told: string[]; lastAt: number | null }; now: number }) => {
      if (memory.lastAt !== null && now - memory.lastAt < 180_000) return null;
      count += 1;
      return story(count <= 2 ? 'a' : 'b');
    });
  };

  it('mai due volte la stessa, e le indicazioni hanno la precedenza', async () => {
    const pickStory = teller();
    const all = await started('tour', { pickStory });
    all.clock.foreground = false;
    await walkAlong(all.controller, all.clock);
    const told = all.notifications.show.mock.calls.filter(([id]) => id === 'walk-story').map(([, title]) => title);
    expect(new Set(told).size).toBe(told.length);
    expect(told[0]).toBe('Storia a');
    expect(pickStory.mock.calls.every(([options]) => 'nextTurnInM' in options)).toBe(true);
  });

  it('una curiosità vera incontrata lungo il percorso: titolo col nome, testo nella lingua, una volta sola', async () => {
    const all = await started('tour', { pickStory });
    all.controller.setVoice(true);
    all.clock.foreground = false;
    await walkAlong(all.controller, all.clock);
    expect(all.controller.getSnapshot().endReason).toBe('arrived');
    const told = all.notifications.show.mock.calls.filter(([id]) => id === 'walk-story');
    expect(told.length).toBeGreaterThan(0);
    for (const [, title, body] of told) {
      const real = STORIES.find((s) => s.name === title)!;
      expect(body).toBe(real.text.it);
      expect(all.speech.say).toHaveBeenCalledWith(`${title}. ${body}`, 'it');
    }
    expect(new Set(told.map(([, title]) => title)).size).toBe(told.length);
  });

  it('spente non si chiede nulla', async () => {
    const pickStory = teller();
    const all = await started('tour', { pickStory });
    all.controller.setStories(false);
    await walkAlong(all.controller, all.clock, {}, 300);
    expect(pickStory).not.toHaveBeenCalled();
    expect(all.preferences.stored.stories).toBe(false);
  });
});

describe('privacy', () => {
  it('nessuna coordinata in preferenze, log, notifiche, voce o rete', async () => {
    const logs = (['log', 'info', 'warn', 'error', 'debug'] as const).map((name) => jest.spyOn(console, name).mockImplementation(() => undefined));
    const fetchSpy = jest.spyOn(global, 'fetch').mockImplementation(async () => new Response());
    const all = await started('transit-stop', { pickStory: () => story('a') });
    all.controller.setVoice(true);
    all.clock.foreground = false;
    await walkAlong(all.controller, all.clock);
    const out = JSON.stringify([
      all.preferences.save.mock.calls,
      all.notifications.show.mock.calls,
      all.speech.say.mock.calls,
      all.location.start.mock.calls,
      logs.flatMap((spy) => spy.mock.calls),
    ]);
    // Latitudini e longitudini di Palermo, in qualunque forma decimale.
    expect(out).not.toMatch(/3[78][.,]\d{2,}|13[.,]\d{3,}/);
    expect(fetchSpy).not.toHaveBeenCalled();
    jest.restoreAllMocks();
  });
});
