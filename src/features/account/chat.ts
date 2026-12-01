// Stato della chat (invio ottimista, come ChatThread del sito) e primo messaggio. Modulo puro.
import { toApiError } from '@/api/errors';
import type { AppLanguage, StartConversationInput } from '@/site/firebaseTypes';
import { mergeMessages, romeDay, type ChatMessage, type ConversationView, type DraftError } from '@/site/messaging';

import { isIsoDay } from './dates';

/** Messaggio già mostrato ma non ancora confermato dal server. */
export interface PendingMessage {
  key: string;
  text: string;
  /** Com'era nel campo: se l'invio fallisce torna lì. */
  raw: string;
  at: number;
}

export type SendError = DraftError | 'rate' | 'send';

export interface ChatState {
  status: 'loading' | 'ready' | 'error';
  error: unknown;
  conversation: ConversationView | null;
  messages: ChatMessage[];
  pending: PendingMessage[];
  draft: string;
  sendError: SendError | null;
}

export const initialChat: ChatState = {
  status: 'loading',
  error: null,
  conversation: null,
  messages: [],
  pending: [],
  draft: '',
  sendError: null,
};

export type ChatAction =
  | { type: 'reset' }
  | { type: 'retry' }
  | { type: 'loaded' | 'received'; conversation: ConversationView; messages: ChatMessage[] }
  | { type: 'loadFailed'; error: unknown }
  | { type: 'draft'; text: string }
  | { type: 'invalid'; problem: DraftError }
  | { type: 'queued'; item: PendingMessage }
  | { type: 'sent'; key: string; message: ChatMessage }
  | { type: 'failed'; key: string; errorKey: 'rate' | 'send' };

const without = (pending: PendingMessage[], key: string) => pending.filter((item) => item.key !== key);

export function chatReducer(state: ChatState, action: ChatAction): ChatState {
  switch (action.type) {
    case 'reset':
      return initialChat;
    case 'retry':
      return { ...state, status: 'loading', error: null };
    case 'loaded':
    case 'received':
      return {
        ...state,
        status: 'ready',
        error: null,
        conversation: action.conversation,
        messages: mergeMessages(state.messages, action.messages),
      };
    case 'loadFailed':
      // Con la chat già aperta un giro andato male si ignora: ci pensa il prossimo.
      return state.status === 'ready' ? state : { ...state, status: 'error', error: action.error };
    case 'draft':
      return { ...state, draft: action.text, sendError: null };
    case 'invalid':
      return { ...state, sendError: action.problem };
    case 'queued':
      return { ...state, pending: [...state.pending, action.item], draft: '', sendError: null };
    case 'sent':
      return { ...state, pending: without(state.pending, action.key), messages: mergeMessages(state.messages, [action.message]) };
    case 'failed': {
      const item = state.pending.find((candidate) => candidate.key === action.key);
      const raw = item?.raw ?? '';
      return {
        ...state,
        pending: without(state.pending, action.key),
        draft: state.draft.trim() === '' ? raw : `${raw}\n${state.draft}`,
        sendError: action.errorKey,
      };
    }
  }
}

/** Chiave sotto `messages.errors` del catalogo del sito. */
export const sendErrorKey = (error: unknown): 'rate' | 'send' => (toApiError(error).key === 'rate-limited' ? 'rate' : 'send');

export type StartError = 'rate' | 'unavailable' | 'verify' | 'ownProperty' | 'send';

export function startErrorKey(error: unknown): StartError {
  switch (toApiError(error).key) {
    case 'own-property':
      return 'ownProperty';
    case 'rate-limited':
      return 'rate';
    case 'not-found':
      return 'unavailable';
    case 'permission-denied':
    case 'email-not-verified':
      return 'verify';
    default:
      return 'send';
  }
}

export function dayKind(day: string, now: number = Date.now()): 'today' | 'yesterday' | 'date' {
  if (day === romeDay(now)) return 'today';
  return day === romeDay(now - 86_400_000) ? 'yesterday' : 'date';
}

export interface NewConversationParams {
  propertyId: string;
  bookingId?: string;
  checkIn?: string;
  checkOut?: string;
  guests?: number;
}

type RawParams = Record<string, string | string[] | undefined>;
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
const ID = /^[A-Za-z0-9_-]{1,128}$/;

/** Parametri di `/messaggi/nuovo`: `casa` obbligatorio; `prenotazione`, `checkIn`, `checkOut`, `guests` facoltativi. */
export function newConversationParams(raw: RawParams): NewConversationParams | null {
  const propertyId = first(raw.casa);
  if (!propertyId || !ID.test(propertyId)) return null;
  const bookingId = first(raw.prenotazione);
  const checkIn = first(raw.checkIn);
  const checkOut = first(raw.checkOut);
  const guests = Number(first(raw.guests));
  return {
    propertyId,
    ...(bookingId && !bookingId.includes('/') ? { bookingId } : {}),
    ...(isIsoDay(checkIn) && isIsoDay(checkOut) && checkOut > checkIn ? { checkIn, checkOut } : {}),
    ...(Number.isInteger(guests) && guests > 0 && guests <= 99 ? { guests } : {}),
  };
}

export function startInput(
  params: NewConversationParams,
  text: string,
  language: AppLanguage,
  guestName: string | null
): StartConversationInput {
  const { propertyId, bookingId, ...stay } = params;
  return {
    propertyId,
    // Con la prenotazione date e ospiti li prende il server da lì.
    ...(bookingId ? { bookingId } : stay),
    text,
    language,
    ...(guestName?.trim() ? { guestName: guestName.trim() } : {}),
  };
}
