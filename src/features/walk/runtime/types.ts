// I contratti del runtime della passeggiata. Il controllore conosce solo queste interfacce: i moduli
// nativi stanno in `expo.ts`, i finti nei test.
import type { AppLanguage } from '@/i18n/languages';

import type { Fix, WalkState, WalkStop } from '../engine';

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
export type StartResult = { ok: true } | { ok: false; reason: StartFailure | 'cancelled' };

export type EndReason = 'stopped' | 'arrived' | 'idle' | 'timeout' | 'replaced';

/** Una curiosità lungo il cammino (compatibile con `Story` di `../stories`). */
export interface WalkStory {
  id: string;
  name: string;
  text: Record<AppLanguage, string>;
  placeId?: string;
  source?: string;
}

export interface WalkStoryMemory {
  told: string[];
  lastAt: number | null;
}

export type PickStory = (options: { at: LatLng; now: number; memory: WalkStoryMemory; nextTurnInM: number | null }) => WalkStory | null;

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
  /** Permesso notifiche negato: si dice una volta. */
  notificationsDenied: boolean;
  voice: boolean;
  stories: boolean;
  story: WalkStory | null;
  endReason: EndReason | null;
  /** Arrivati a una fermata: le partenze da aprire, con la meta di partenza. */
  departuresFor: (LatLng & { name: string }) | null;
}

export interface LocationPort {
  /** Chiede il solo permesso «mentre usi l'app». */
  requestPermission(): Promise<'granted' | 'denied' | 'blocked'>;
  hasPermission(): Promise<boolean>;
  servicesEnabled(): Promise<boolean>;
  current(): Promise<Fix>;
  /** Aggiornamenti in background, con il servizio in primo piano. Va chiamata ad app aperta. */
  start(service: { title: string; body: string }): Promise<void>;
  stop(): Promise<void>;
}

export type NoticeId = 'walk-turn' | 'walk-stop' | 'walk-route' | 'walk-story' | 'walk-end';

export interface NotificationsPort {
  /** Canale e permesso; false se le notifiche non si possono mostrare. */
  prepare(channelName: string): Promise<boolean>;
  /** Lo stesso identificatore sostituisce la notifica precedente. */
  show(id: NoticeId, title: string, body: string): Promise<void>;
  dismiss(ids: readonly NoticeId[]): Promise<void>;
}

export interface SpeechPort {
  /** Interrompe la frase in corso e dice questa. */
  say(text: string, language: AppLanguage): void;
  stop(): void;
}

export interface PreferencesPort {
  load(): Promise<{ voice?: boolean; stories?: boolean }>;
  save(preferences: { voice: boolean; stories: boolean }): Promise<void>;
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
