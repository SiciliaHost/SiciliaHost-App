// Il modulo «Proponi un evento»: maschere, convalida e codici d'errore. I limiti ricalcano
// functions/src/events/submission/validateSubmission.ts del sito; il server ha l'ultima parola.
// Non c'è un selettore di date: data e ora si scrivono in cifre.
import type { EventProposal } from '@/site/api';
import { romeCalendarDay } from '@/site/eventDate';
import type { EventGenre } from '@/site/types';

import { safeWebUrl } from '../links';
import { isEmail } from './validation';

export const MAX_GENRES = 3;

export interface ProposalDraft {
  title: string;
  description: string;
  genres: EventGenre[];
  venueName: string;
  address: string;
  /** GG/MM/AAAA */
  date: string;
  /** OO:MM */
  startTime: string;
  endTime: string;
  ticketUrl: string;
  priceInfo: string;
  organizerName: string;
  email: string;
  consent: boolean;
}

export const EMPTY_PROPOSAL: ProposalDraft = {
  title: '',
  description: '',
  genres: [],
  venueName: '',
  address: '',
  date: '',
  startTime: '',
  endTime: '',
  ticketUrl: '',
  priceInfo: '',
  organizerName: '',
  email: '',
  consent: false,
};

const onlyDigits = (input: string, max: number) => input.replace(/\D/g, '').slice(0, max);

/** Il separatore compare solo quando c'è una cifra dopo: così si cancella senza incastrarsi. */
export function maskDate(input: string): string {
  const digits = onlyDigits(input, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join('/');
}

export function maskTime(input: string): string {
  let digits = onlyDigits(input, 4);
  // «9» non può essere l'inizio di un'ora a due cifre: è «09».
  if (digits[0] > '2') digits = `0${digits}`.slice(0, 4);
  return [digits.slice(0, 2), digits.slice(2)].filter(Boolean).join(':');
}

export function parseDate(masked: string): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(masked);
  if (!match) return null;
  const iso = `${match[3]}-${match[2]}-${match[1]}`;
  const date = new Date(`${iso}T12:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === iso ? iso : null;
}

export const parseTime = (masked: string): string | null => (/^([01]\d|2[0-3]):[0-5]\d$/.test(masked) ? masked : null);

// L'ora di adesso a Roma, per confrontarla con quella scritta. Solo format(): su Hermes
// formatToParts non è stato verificato.
const ROME_TIME = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

function addDays(day: string, days: number): string {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export type ProposalField = keyof ProposalDraft;
/** I codici sono quelli del server (`submitEvent.errors.<codice>`), più `consent`. */
export type ProposalErrors = Partial<Record<ProposalField, string>>;

const between = (value: string, min: number, max: number) => value.trim().length >= min && value.trim().length <= max;

export function validateProposal(draft: ProposalDraft, now: Date): ProposalErrors {
  const errors: ProposalErrors = {};
  if (!between(draft.title, 3, 120)) errors.title = 'title';
  if (!between(draft.description, 20, 2000)) errors.description = 'description';
  if (draft.genres.length < 1 || draft.genres.length > MAX_GENRES) errors.genres = 'genres';
  if (!between(draft.venueName, 2, 120)) errors.venueName = 'venueName';
  if (!between(draft.address, 3, 200)) errors.address = 'address';

  const day = parseDate(draft.date);
  const start = parseTime(draft.startTime);
  if (!day) errors.date = 'date';
  if (!start) errors.startTime = 'date';
  if (day && start) {
    const today = romeCalendarDay(now.getTime());
    if (`${day} ${start}` < `${today} ${ROME_TIME.format(now)}`) errors.date = 'date_past';
    else if (day > addDays(today, 366)) errors.date = 'date_far';
  }
  if (draft.endTime && !parseTime(draft.endTime)) errors.endTime = 'endTime';

  const ticket = draft.ticketUrl.trim();
  if (ticket && (ticket.length > 500 || !safeWebUrl(ticket))) errors.ticketUrl = 'ticketUrl';
  if (draft.priceInfo.trim().length > 80) errors.priceInfo = 'priceInfo';
  if (!between(draft.organizerName, 2, 100)) errors.organizerName = 'organizerName';
  if (!isEmail(draft.email, 120)) errors.email = 'email';
  if (!draft.consent) errors.consent = 'consent';
  return errors;
}

/** Da chiamare solo con una proposta senza errori. */
export function toProposalPayload(draft: ProposalDraft): EventProposal {
  const optional = (value: string) => value.trim() || undefined;
  const payload: EventProposal = {
    title: draft.title.trim(),
    description: draft.description.trim(),
    genres: draft.genres,
    venueName: draft.venueName.trim(),
    address: draft.address.trim(),
    date: parseDate(draft.date) ?? '',
    startTime: draft.startTime,
    endTime: optional(draft.endTime),
    ticketUrl: optional(draft.ticketUrl),
    priceInfo: optional(draft.priceInfo),
    organizerName: draft.organizerName.trim(),
    email: draft.email.trim(),
    website: '', // campo trappola: dall'app è sempre vuoto
  };
  return JSON.parse(JSON.stringify(payload)) as EventProposal;
}

export function toggleGenre(genres: EventGenre[], genre: EventGenre): EventGenre[] {
  if (genres.includes(genre)) return genres.filter((g) => g !== genre);
  return genres.length >= MAX_GENRES ? genres : [...genres, genre];
}

// Codice del server -> campo del modulo.
const FIELD_OF: Record<string, ProposalField> = {
  title: 'title',
  description: 'description',
  genres: 'genres',
  venueName: 'venueName',
  address: 'address',
  date: 'date',
  date_past: 'date',
  date_far: 'date',
  endTime: 'endTime',
  ticketUrl: 'ticketUrl',
  priceInfo: 'priceInfo',
  organizerName: 'organizerName',
  email: 'email',
};
const OTHER_CODES = ['rate_limited', 'too_many_pending'];

export const proposalServerField = (code: string): ProposalField | null =>
  Object.hasOwn(FIELD_OF, code) ? FIELD_OF[code] : null;

export function proposalErrorKey(code: string): string {
  if (code === 'network') return 'app.core.errors.network';
  const known = proposalServerField(code) !== null || OTHER_CODES.includes(code);
  return `submitEvent.errors.${known ? code : 'generic'}`;
}
