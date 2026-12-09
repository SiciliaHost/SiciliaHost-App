// Le categorie del megamenu del Profilo e le loro anteprime (come ProfileHub.kt dell'app host).
// Modulo puro: le parole arrivano da `text(chiave completa)`.
import type { HubPreview } from '@/ui/hub/hubLogic';

export const PROFILE_SECTIONS = ['stays', 'account', 'language', 'messages', 'info', 'host'] as const;
export type ProfileSectionId = (typeof PROFILE_SECTIONS)[number];

export interface ProfileMenuState {
  signedIn: boolean;
  verified: boolean;
  email: string | null;
  languageName: string;
  /** Conversazioni con risposte da leggere. */
  unread: number;
}

export type ProfileText = (key: string, values?: Record<string, string | number>) => string;

/** Senza accesso Soggiorni, Account e Messaggi non hanno niente da mostrare: l'invito ad accedere è in cima. */
export const profileSectionVisible = (id: ProfileSectionId, signedIn: boolean): boolean =>
  signedIn || (id !== 'stays' && id !== 'account' && id !== 'messages');

export function profilePreview(id: ProfileSectionId, state: ProfileMenuState, text: ProfileText): HubPreview {
  const key = (name: string) => `app.account.profile.${name}`;
  switch (id) {
    case 'stays':
      return { lines: [text(key('staysPreview'))] };
    case 'account':
      return {
        lines: [state.email ?? '', text(key('accountPreview'))].filter(Boolean),
        alert: state.verified ? null : text(key('verifyPreview')),
      };
    case 'language':
      return { lines: [state.languageName] };
    case 'messages':
      if (!state.verified) return { lines: [text(key('verifyPreview'))], alert: null };
      return {
        lines: [text(key('messagesPreview'))],
        alert: state.unread > 0 ? text(key('unread'), { count: state.unread }) : null,
      };
    case 'info':
      return { lines: [text(key('infoPreview'))] };
    case 'host':
      return { lines: [text(key('becomeHostPreview'))] };
  }
}
