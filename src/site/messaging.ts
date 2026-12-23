// File copiato dal sito (SiciliaHost, ref 7bdfba1f7e0a926d9aef31ce81ba07feb85aa751): site/src/lib/messaging.ts
// NON modificare a mano: si rigenera con `npm run sync:site`.
// site/src/lib/messaging.ts
// Messaggistica interna ospite ↔ host: tipi (specchio di functions/src/messaging/messagingApi.ts) e
// logica pura della chat (unione dei messaggi del polling, raggruppamento per giorno, validazione).
import type { MultilingualText } from './types';

export type MessagingRole = 'guest' | 'host';
export type BookingStatus = 'pending_payment' | 'awaiting_confirmation' | 'confirmed' | 'cancelled' | 'conflict';

export interface HostContact {
  name: string | null;
  phone: string | null;
  phoneUrl: string | null;
  whatsapp: string | null;
  whatsappUrl: string | null;
}

export interface HostContactDetails {
  phone: string | null;
  whatsapp: string | null;
}

export interface StayRequest {
  checkIn: string | null;
  checkOut: string | null;
  guests: number | null;
}

export interface BookingSummary {
  id: string;
  status: BookingStatus;
  checkIn: string;
  checkOut: string;
  guests: number | null;
  totalPrice: number | null;
  depositAmount: number | null;
}

export interface ConversationView {
  id: string;
  propertyId: string;
  propertyTitle: MultilingualText;
  coverPhoto: string | null;
  guestName: string;
  guestEmail: string | null;
  request: StayRequest;
  booking: BookingSummary | null;
  hostContact: HostContact | null;
  lastMessage: { text: string; from: 'guest' | 'host' | 'system'; at: number } | null;
  unread: boolean;
  updatedAt: number;
}

export interface ChatMessage {
  id: string;
  from: 'guest' | 'host' | 'system';
  text: string;
  at: number;
  context: (StayRequest & { bookingId: string | null }) | null;
}

export interface MessagingStatus {
  host: { enabled: boolean; unread: number };
  guest: { enabled: boolean; unread: number };
}

export const MAX_TEXT = 2000;
export const POLL_MS = 8000;

// I messaggi del polling si aggiungono senza doppioni (un invio appena fatto può tornare anche dal server).
export function mergeMessages(current: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] {
  const byId = new Map(current.map((m) => [m.id, m]));
  for (const m of incoming) byId.set(m.id, m);
  return [...byId.values()].sort((a, b) => a.at - b.at || a.id.localeCompare(b.id));
}

export function lastAt(messages: ChatMessage[]): number | undefined {
  return messages.length > 0 ? messages[messages.length - 1].at : undefined;
}

// Giorno di Roma (YYYY-MM-DD) di un istante: le separazioni «oggi», «ieri», data.
export function romeDay(ms: number): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' }).format(
    new Date(ms)
  );
}

export function groupByDay(messages: ChatMessage[]): { day: string; messages: ChatMessage[] }[] {
  const groups: { day: string; messages: ChatMessage[] }[] = [];
  for (const m of messages) {
    const day = romeDay(m.at);
    const last = groups[groups.length - 1];
    if (last && last.day === day) last.messages.push(m);
    else groups.push({ day, messages: [m] });
  }
  return groups;
}

export type DraftError = 'empty' | 'tooLong';

export function draftError(text: string): DraftError | null {
  const trimmed = text.trim();
  if (trimmed === '') return 'empty';
  if (trimmed.length > MAX_TEXT) return 'tooLong';
  return null;
}

export function nights(checkIn: string, checkOut: string): number {
  return Math.round((Date.parse(`${checkOut}T00:00:00Z`) - Date.parse(`${checkIn}T00:00:00Z`)) / 86_400_000);
}

// Le date da mettere in evidenza: quelle della prenotazione se c'è, altrimenti della richiesta.
export function stayDetails(c: Pick<ConversationView, 'booking' | 'request'>): StayRequest {
  if (c.booking) return { checkIn: c.booking.checkIn, checkOut: c.booking.checkOut, guests: c.booking.guests ?? c.request.guests };
  return c.request;
}

// --- Recapiti dell'host (stessi controlli di functions/src/messaging/contactDetails.ts) ---

export function internationalDigits(phone: string): string {
  const compact = phone.replace(/[\s().\-/]/g, '');
  if (compact.startsWith('+')) return compact.slice(1);
  if (compact.startsWith('00')) return compact.slice(2);
  return `39${compact}`;
}

export function isValidPhone(value: string): boolean {
  const text = value.trim();
  if (text === '') return true;
  if (text.length > 30 || !/^\+?[0-9\s().\-/]+$/.test(text)) return false;
  return /^[1-9][0-9]{6,14}$/.test(internationalDigits(text));
}
