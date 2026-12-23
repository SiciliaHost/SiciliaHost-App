// I contratti del runtime della passeggiata. Il controllore conosce solo queste interfacce: i moduli
// nativi stanno in `expo.ts`, i finti nei test.
import type { AppLanguage } from '@/i18n/languages';

import type { Fix, WalkState, WalkStop } from '../engine';
import type { Story, StoryMemory } from '../stories/types';

export type LatLng = { lat: number; lng: number };

/** Che cosa ha avviato la passeggiata. */
export type WalkKind = 'place' | 'transit-stop' | 'tour';

export interface WalkRequest {
  kind: WalkKind;
  stops: WalkStop[];
  language: AppLanguage;
  /** Solo `transit-stop`: la meta del viaggio coi mezzi, da riprendere all'arrivo alla fermata. */
  destination?: LatLng & { name: string };
}

export type StartFailure = 'outside' | 'unreachable' | 'too-far' | 'denied' | 'blocked' | 'services-off' | 'no-position' | 'failed';
export type StartResult =
  | { ok: true }
  | { ok: false; reason: StartFailure | 'cancelled' }
  /** Prima va mostrato l'avviso sulla posizione. `asksPermission`: subito dopo il sistema chiederà il permesso. */
  | { ok: false; reason: 'notice'; asksPermission: boolean };

export type EndReason = 'stopped' | 'arrived' | 'idle' | 'timeout' | 'replaced';

export type PickStory = (options: { at: LatLng; now: number; memory: StoryMemory; nextTurnInM: number | null }) => Story | null;

export interface WalkSnapshot {
  status: 'idle' | 'starting' | 'walking' | 'ended';
  kind: WalkKind | null;
  /** Lo stato del motore; null quando non si cammina. */
  walk: WalkState | null;
  /** L'ultima posizione buona, solo in memoria e solo mentre si cammina. */
  position: LatLng | null;
  signal: 'waiting' | 'ok' | 'weak';
  /** Posizione del telefono spenta o permesso tolto a metà strada. */
  location: 'ok' | 'off' | 'denied';
  /** Il percorso è appena stato ricalcolato. */
  rerouted: boolean;
  /** La prima tappa che non si raggiunge a piedi: ci si va con bus e tram. */
  busStop: WalkStop | null;
  /** L'ultima tappa della parte a piedi. */
  target: WalkStop | null;
  /** Permesso notifiche negato: non se ne mandano. */
  notificationsDenied: boolean;
  /** La passeggiata in cui lo si dice (la prima soltanto). */
  notificationsNotice: boolean;
  voice: boolean;
  stories: boolean;
  story: Story | null;
  endReason: EndReason | null;
  /** Arrivati a una fermata: le partenze da aprire, con la meta di partenza. */
  departuresFor: (LatLng & { name: string }) | null;
  /** Le partenze di questo arrivo sono già state aperte: la notifica non deve coprirle. */
  departuresOpened: boolean;
}

export interface LocationPort {
  /** Chiede il solo permesso «mentre usi l'app». */
  requestPermission(): Promise<'granted' | 'denied' | 'blocked'>;
  hasPermission(): Promise<boolean>;
  /** Vero se `requestPermission` farà comparire la richiesta del sistema. Non chiede nulla. */
  willAsk(): Promise<boolean>;
  servicesEnabled(): Promise<boolean>;
  current(): Promise<Fix>;
  /** Aggiornamenti in background, con il servizio in primo piano. Va chiamata ad app aperta. */
  start(service: { title: string; body: string }): Promise<void>;
  stop(): Promise<void>;
}

export type NoticeId = 'walk-turn' | 'walk-stop' | 'walk-route' | 'walk-story' | 'walk-end';

export interface NotificationsPort {
  /** Canale e, solo con `ask`, richiesta del permesso; false se le notifiche non si possono mostrare. */
  prepare(channelName: string, ask: boolean): Promise<boolean>;
  /** Lo stesso identificatore sostituisce la notifica precedente. */
  show(id: NoticeId, title: string, body: string): Promise<void>;
  dismiss(ids: readonly NoticeId[]): Promise<void>;
}

export interface SpeechPort {
  /** Interrompe la frase in corso e dice questa. */
  say(text: string, language: AppLanguage): void;
  stop(): void;
}

/** Ciò che si ricorda fra una passeggiata e l'altra: solo sì e no. */
export interface WalkPreferences {
  voice: boolean;
  stories: boolean;
  /** Il permesso delle notifiche è già stato chiesto: non si chiede più. */
  notificationsAsked: boolean;
  /** Si è già detto che le notifiche sono negate: non si ripete. */
  notificationsTold: boolean;
  /** Ha accettato l'avviso sulla posizione (e il permesso): non si ripete. */
  noticeAccepted: boolean;
}

export interface PreferencesPort {
  load(): Promise<Partial<WalkPreferences>>;
  save(preferences: WalkPreferences): Promise<void>;
}

export interface WalkDeps {
  location: LocationPort;
  notifications: NotificationsPort;
  speech: SpeechPort;
  preferences: PreferencesPort;
  pickStory: PickStory;
  now(): number;
  isForeground(): boolean;
  /** Si risolve quando l'app è in primo piano (subito dopo un dialogo di sistema può non esserlo). */
  whenForeground(): Promise<void>;
}
