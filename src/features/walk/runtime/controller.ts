// La passeggiata, fuori da React: una macchina a stati (idle → starting → walking → ended) con tutto
// ciò che è nativo iniettato. La usano sia la schermata sia il task in background (una sola istanza,
// `instance.ts`). Le posizioni restano in memoria: qui non si salva, non si scrive nei log, non si
// manda nulla in rete.
import type { AppLanguage } from '@/i18n/languages';

import { advance, isInWalkArea, planWalk, startWalk, type Fix, type GuideEvent, type WalkState, type WalkStop } from '../engine';
import { metersBetween } from '../engine/projection';
import { currentInstruction } from './instruction';
import { walkableStops } from './stops';
import { sentence, walkT } from './texts';
import type { StoryMemory } from '../stories/types';
import type { EndReason, NoticeId, StartFailure, StartResult, WalkDeps, WalkRequest, WalkSnapshot } from './types';

export const IDLE_LIMIT_MS = 30 * 60_000;
/** In un tour ci si ferma a visitare: un museo o un pranzo durano ben più di mezz'ora. */
export const TOUR_IDLE_LIMIT_MS = 2 * 60 * 60_000;
export const TOTAL_LIMIT_MS = 4 * 60 * 60_000;
/** Un percorso a tappe dura anche 8 ore («La tua giornata», «Mare»), più i ritardi. */
export const TOUR_TOTAL_LIMIT_MS = 10 * 60 * 60_000;
/** Attorno a una tappa raggiunta si sta visitando: niente «fuori percorso», e ogni svolta si dice di rado. */
const VISIT_RADIUS_M = 150;
const VISIT_REPEAT_MS = 20 * 60_000;
/** Spostarsi meno di così non è «muoversi». */
const IDLE_RADIUS_M = 30;
export const WEAK_ACCURACY_M = 60;
const REROUTED_SHOWN_MS = 10_000;
const ALL_NOTICES: readonly NoticeId[] = ['walk-turn', 'walk-stop', 'walk-route', 'walk-story', 'walk-end'];

const BLANK: Omit<WalkSnapshot, 'voice' | 'stories' | 'status'> = {
  kind: null,
  walk: null,
  position: null,
  signal: 'waiting',
  location: 'ok',
  rerouted: false,
  busStop: null,
  target: null,
  notificationsDenied: false,
  notificationsNotice: false,
  departuresOpened: false,
  story: null,
  endReason: null,
  departuresFor: null,
};

export function createWalkController(deps: WalkDeps) {
  let snapshot: WalkSnapshot = { ...BLANK, status: 'idle', voice: false, stories: true };
  const listeners = new Set<() => void>();
  /** Cambia a ogni avvio e a ogni fine: un avvio superato si abbandona. */
  let generation = 0;
  let request: WalkRequest | null = null;
  let startedAt = 0;
  let anchor: { lat: number; lng: number; at: number } | null = null;
  let reroutedAt = 0;
  /** La tappa che si sta visitando, e quando si è detta ogni svolta da lì. */
  let visit: { lat: number; lng: number; told: Map<string, number> } | null = null;
  const memory: StoryMemory = { told: [], lastAt: null };

  // Avvio e arresto degli aggiornamenti uno alla volta, nell'ordine in cui sono chiesti.
  let chain: Promise<unknown> = Promise.resolve();
  function inOrder<T>(job: () => Promise<T>): Promise<T> {
    const result = chain.then(job);
    chain = result.catch(() => undefined);
    return result;
  }
  const stopUpdates = () => inOrder(() => deps.location.stop()).catch(() => undefined);

  function set(patch: Partial<WalkSnapshot>) {
    snapshot = { ...snapshot, ...patch };
    listeners.forEach((listener) => listener());
  }

  const language = (): AppLanguage => request?.language ?? 'it';
  const service = () => ({ title: walkT(language())('service.title'), body: walkT(language())('service.body') });

  // Le preferenze (solo sì e no, nessun dato di posizione) si leggono una volta.
  let asked = false;
  let told = false;
  let noticed = false;
  const save = () =>
    void deps.preferences
      .save({ voice: snapshot.voice, stories: snapshot.stories, notificationsAsked: asked, notificationsTold: told, noticeAccepted: noticed })
      .catch(() => undefined);
  let preferencesRead: Promise<void> | null = null;
  const touched = new Set<'voice' | 'stories'>();
  function loadPreferences(): Promise<void> {
    preferencesRead ??= deps.preferences
      .load()
      .then(({ voice, stories, notificationsAsked, notificationsTold, noticeAccepted }) => {
        asked = asked || !!notificationsAsked;
        told = told || !!notificationsTold;
        noticed = noticed || !!noticeAccepted;
        set({
          voice: touched.has('voice') ? snapshot.voice : (voice ?? false),
          stories: touched.has('stories') ? snapshot.stories : (stories ?? true),
        });
      })
      .catch(() => undefined);
    return preferencesRead;
  }

  function say(text: string) {
    if (snapshot.voice) deps.speech.say(text, language());
  }

  /** Notifica solo se l'app non è in primo piano: altrimenti c'è la schermata. */
  async function notify(id: NoticeId, title: string, body: string) {
    if (deps.isForeground() || snapshot.notificationsDenied) return;
    await deps.notifications.show(id, title, body).catch(() => undefined);
  }

  /** L'unica uscita: spegne tutto, comunque sia finita. */
  async function finish(reason: EndReason): Promise<void> {
    if (snapshot.status !== 'walking' && snapshot.status !== 'starting') return;
    generation += 1;
    const wasStarting = snapshot.status === 'starting';
    const ending = request;
    const { target, busStop } = snapshot;
    const transitStop = reason === 'arrived' && ending?.kind === 'transit-stop';
    anchor = null;
    visit = null;
    set({
      status: wasStarting ? 'idle' : 'ended',
      walk: null,
      position: null,
      signal: 'waiting',
      location: 'ok',
      rerouted: false,
      story: null,
      endReason: wasStarting ? null : reason,
      busStop: reason === 'arrived' ? busStop : null,
      departuresFor: transitStop ? (ending.destination ?? null) : null,
    });
    deps.speech.stop();
    await stopUpdates();
    await deps.notifications.dismiss(ALL_NOTICES).catch(() => undefined);
    // Il saluto di arrivo viene dopo la pulizia: la notifica resta, e toccandola si riapre la guida.
    if (reason === 'arrived' && target && ending) {
      const t = walkT(ending.language);
      const title = t('notify.arrived', { name: target.name });
      const body = transitStop ? t('notify.departures') : busStop ? t('notify.bus', { name: busStop.name }) : t('notify.done');
      say(title);
      await notify('walk-end', title, body);
    } else if (!wasStarting && ending && (reason === 'idle' || reason === 'timeout')) {
      // Chiusa da sola, magari col telefono in tasca: si dice, altrimenti sembra ancora attiva.
      const t = walkT(ending.language);
      const title = t(`screen.ended.${reason}`);
      say(title);
      await notify('walk-end', title, t('notify.tap'));
    }
  }

  function overLimit(now: number): EndReason | null {
    const tour = request?.kind === 'tour';
    if (now - startedAt >= (tour ? TOUR_TOTAL_LIMIT_MS : TOTAL_LIMIT_MS)) return 'timeout';
    if (anchor && now - anchor.at >= (tour ? TOUR_IDLE_LIMIT_MS : IDLE_LIMIT_MS)) return 'idle';
    return null;
  }

  /** Durante una visita il GPS balla: si tace il fuori percorso e non si ripete la stessa svolta. */
  function worthTelling(events: GuideEvent[], walk: WalkState, fix: Fix, now: number): GuideEvent[] {
    if (visit && metersBetween(visit, fix) > VISIT_RADIUS_M) visit = null;
    const kept = events.filter((event) => {
      if (event.type === 'stop-reached' || !visit) return true;
      if (event.type !== 'turn') return false;
      const key = `${event.step.maneuver}|${event.step.street ?? ''}`;
      const last = visit.told.get(key);
      if (last !== undefined && now - last < VISIT_REPEAT_MS) return false;
      visit.told.set(key, now);
      return true;
    });
    const reached = events.filter((event) => event.type === 'stop-reached').at(-1);
    if (reached) {
      const { lat, lng } = walk.plan.stops[reached.stopIndex];
      visit = { lat, lng, told: new Map() };
    }
    return kept;
  }

  async function handleEvents(events: GuideEvent[], walk: WalkState) {
    const t = walkT(language());
    // A voce tutto in una frase sola: una frase nuova interrompe la precedente.
    const spoken: string[] = [];
    for (const event of events) {
      if (event.type === 'turn') {
        const text = sentence(t, {
          maneuver: event.step.maneuver,
          street: event.step.street,
          meters: event.phase === 'soon' ? event.inM : null,
          name: null,
        });
        spoken.push(text);
        await notify('walk-turn', text, t('notify.tap'));
      } else if (event.type === 'stop-reached') {
        const reached = walk.plan.stops[event.stopIndex];
        const title = t('notify.arrived', { name: reached.name });
        const next = t('notify.next', { name: walk.plan.stops[event.stopIndex + 1].name });
        const after = currentInstruction(walk);
        const body = after ? `${next}. ${sentence(t, after)}` : next;
        spoken.push(`${title}. ${body}`);
        await notify('walk-stop', title, body);
      } else {
        const rerouted = events.some((e) => e.type === 'rerouted');
        // `off-route` e `rerouted` arrivano insieme: un avviso solo.
        if (event.type === 'rerouted' && events.some((e) => e.type === 'off-route')) continue;
        const title = t(rerouted ? 'notify.rerouted' : 'notify.offRoute');
        const after = rerouted ? currentInstruction(walk) : null;
        const body = after ? sentence(t, after) : t('notify.tap');
        spoken.push(after ? `${title}. ${body}` : title);
        await notify('walk-route', title, body);
      }
    }
    if (spoken.length > 0) say(spoken.join('. '));
  }

  /** La curiosità viene solo quando non c'è nulla da dire sulla strada. */
  async function tellStory(walk: WalkState, fix: Fix, now: number) {
    if (!snapshot.stories || walk.offRoute) return;
    const story = deps.pickStory({
      at: { lat: fix.lat, lng: fix.lng },
      now,
      memory: { told: [...memory.told], lastAt: memory.lastAt },
      nextTurnInM: walk.nextStep ? walk.nextInM : null,
    });
    if (!story || memory.told.includes(story.id)) return;
    memory.told.push(story.id);
    memory.lastAt = now;
    set({ story });
    const text = story.text[language()] || story.text.it;
    say(`${story.name}. ${text}`);
    await notify('walk-story', story.name, text);
  }

  async function onFix(fix: Fix): Promise<void> {
    if (snapshot.status !== 'walking' || !snapshot.walk) return;
    const now = deps.now();
    // Un GPS che non dichiara l'errore vale come segnale debole.
    const accuracyM = Number.isFinite(fix.accuracyM) ? fix.accuracyM : Infinity;
    const good = accuracyM <= WEAK_ACCURACY_M;
    if (good && (!anchor || metersBetween(anchor, fix) > IDLE_RADIUS_M)) anchor = { lat: fix.lat, lng: fix.lng, at: now };
    const limit = overLimit(now);
    if (limit) return finish(limit);
    if (!good) {
      set({ signal: 'weak' });
      return;
    }
    const before = snapshot.walk;
    const { state, events } = advance(before, { ...fix, accuracyM });
    const rerouted = events.some((e) => e.type === 'rerouted');
    if (rerouted) reroutedAt = now;
    set({
      walk: state,
      position: { lat: fix.lat, lng: fix.lng },
      signal: 'ok',
      location: 'ok',
      rerouted: rerouted || (snapshot.rerouted && now - reroutedAt < REROUTED_SHOWN_MS),
    });
    if (state.finished) return finish('arrived');
    const news = worthTelling(events, state, fix, now);
    if (news.length > 0) await handleEvents(news, state);
    else await tellStory(state, fix, now);
  }

  return {
    getSnapshot: (): WalkSnapshot => snapshot,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    loadPreferences,

    /**
     * La prima volta, senza `noticeAccepted`, non legge e non chiede nulla: risponde `notice`. Chi avvia
     * mostra l'avviso sulla posizione e, solo dopo il tocco sul pulsante, richiama con `noticeAccepted`.
     */
    async start(next: WalkRequest, { noticeAccepted = false } = {}): Promise<StartResult> {
      // Due passeggiate (o due servizi) insieme non esistono.
      await finish('replaced');
      const mine = ++generation;
      const stale = () => mine !== generation;
      request = next;
      set({ ...BLANK, status: 'starting', kind: next.kind });
      const fail = (reason: StartFailure | 'cancelled'): StartResult => {
        if (!stale()) set({ ...BLANK, status: 'idle' });
        return { ok: false, reason: stale() ? 'cancelled' : reason };
      };
      try {
        await loadPreferences();
        if (next.stops.length === 0 || !isInWalkArea(next.stops[0])) return fail('outside');
        if (!noticed && !noticeAccepted) {
          const asksPermission = await deps.location.willAsk();
          if (stale()) return fail('cancelled');
          set({ ...BLANK, status: 'idle' });
          return { ok: false, reason: 'notice', asksPermission };
        }
        const permission = await deps.location.requestPermission();
        if (permission !== 'granted') return fail(permission);
        // Il sì si ricorda solo col permesso dato: chi lo nega al sistema, la volta dopo rivede l'avviso.
        if (!noticed) {
          noticed = true;
          save();
        }
        if (!(await deps.location.servicesEnabled())) return fail('services-off');
        let here: Fix;
        try {
          here = await deps.location.current();
        } catch {
          return fail('no-position');
        }
        if (stale()) return fail('cancelled');
        if (!isInWalkArea(here)) return fail('outside');
        const { walk: stops, next: busStop } = walkableStops(here, next.stops);
        if (stops.length === 0) return fail('too-far');
        const planned = planWalk(here, stops);
        if (!planned.ok) return fail(planned.reason);

        const t = walkT(next.language);
        // Il permesso si chiede solo alla prima passeggiata; poi si legge e basta.
        const allowed = await deps.notifications.prepare(t('channel'), !asked).catch(() => false);
        const notice = !allowed && !told;
        asked = true;
        told = told || notice;
        save();
        await deps.whenForeground();
        if (stale()) return fail('cancelled');
        await inOrder(() => deps.location.start(service()));
        // «Termina» (o un altro avvio) mentre partiva: il suo arresto è già in coda dopo di noi.
        if (stale()) return { ok: false, reason: 'cancelled' };

        startedAt = deps.now();
        anchor = { lat: here.lat, lng: here.lng, at: startedAt };
        memory.lastAt = null;
        visit = null;
        const walk = startWalk(planned.plan);
        const good = here.accuracyM <= WEAK_ACCURACY_M;
        set({
          status: 'walking',
          walk,
          position: { lat: here.lat, lng: here.lng },
          signal: good ? 'ok' : 'weak',
          busStop,
          target: stops[stops.length - 1] as WalkStop,
          notificationsDenied: !allowed,
          notificationsNotice: notice,
        });
        const first = currentInstruction(walk);
        if (first) say(sentence(t, first));
        return { ok: true };
      } catch {
        await stopUpdates();
        return fail('failed');
      }
    },

    /** «Termina». */
    end: () => finish('stopped'),

    /** Tutti i fix di un giro del task, in ordine. Senza passeggiata si spengono gli aggiornamenti e basta. */
    async handleFixes(fixes: readonly Fix[]): Promise<void> {
      if (snapshot.status === 'starting') return;
      if (snapshot.status !== 'walking') return this.stopOrphan();
      for (const fix of fixes) await onFix(fix);
    },

    /** Aggiornamenti rimasti accesi senza passeggiata (app chiusa dal sistema): si spengono. */
    stopOrphan(): Promise<void> {
      return inOrder(async () => {
        if (snapshot.status === 'idle' || snapshot.status === 'ended') await deps.location.stop();
      }).catch(() => undefined);
    },

    /**
     * Controlli che non aspettano un fix: limiti di tempo, permesso e posizione del telefono. La chiama
     * la schermata a intervalli e il ritorno in primo piano.
     */
    async check(): Promise<void> {
      if (snapshot.status !== 'walking') return;
      const limit = overLimit(deps.now());
      if (limit) return finish(limit);
      const mine = generation;
      let location: WalkSnapshot['location'];
      try {
        location = !(await deps.location.hasPermission()) ? 'denied' : (await deps.location.servicesEnabled()) ? 'ok' : 'off';
      } catch {
        return;
      }
      if (mine !== generation) return;
      const back = location === 'ok' && snapshot.location !== 'ok';
      if (location !== snapshot.location) set({ location, ...(location === 'ok' ? {} : { signal: 'waiting' as const }) });
      // Tornata la posizione, gli aggiornamenti si registrano di nuovo (solo ad app aperta).
      if (back && deps.isForeground()) await inOrder(() => deps.location.start(service())).catch(() => undefined);
    },

    /** L'app è tornata in primo piano: le notifiche di strada non servono più. */
    async foreground(): Promise<void> {
      if (snapshot.status !== 'walking') return;
      await deps.notifications.dismiss(ALL_NOTICES).catch(() => undefined);
      await this.check();
    },

    setVoice(voice: boolean) {
      touched.add('voice');
      set({ voice });
      save();
      if (!voice) deps.speech.stop();
      else if (snapshot.walk) {
        const now = currentInstruction(snapshot.walk);
        if (now) say(sentence(walkT(language()), now));
      }
    },

    setStories(stories: boolean) {
      touched.add('stories');
      set({ stories, ...(stories ? {} : { story: null }) });
      save();
    },

    dismissStory: () => set({ story: null }),

    setLanguage(next: AppLanguage) {
      if (request && request.language !== next) {
        request = { ...request, language: next };
        set({});
      }
    },

    /** Le partenze sono state aperte: non si riaprono. */
    consumeDepartures: () => set({ departuresFor: null, departuresOpened: true }),
  };
}

export type WalkController = ReturnType<typeof createWalkController>;
