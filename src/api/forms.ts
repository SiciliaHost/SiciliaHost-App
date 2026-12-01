// Moduli pubblici (POST). Non lanciano: rispondono { ok: false, error } con il codice del server
// («rate_limited», «send_failed», …), oppure 'network' se la richiesta non parte, oppure
// 'generic'. L'area che li usa traduce il codice con i propri testi (come fa il sito con t.has).
import type { EventProposal, EventProposalResult, HostMessagePayload, HostMessageResult } from '@/site/api';

import { toApiError } from './errors';
import { request } from './http';

// sendSupportMessage e la pagina /assistenza non sono ancora in origin/master del sito (ramo
// feat/pagina-assistenza, funzione già pubblicata): il tipo è scritto qui a mano. Quando il ramo
// sarà unito, aggiungerlo al sync e cancellare questa definizione.
export interface SupportMessagePayload {
  name: string;
  email: string;
  message: string;
  language: string;
  website: string; // campo trappola: sempre '' dal modulo vero
}

interface FormBody {
  ok?: boolean;
  error?: string;
  posterStored?: boolean;
}

async function postForm(path: string, payload: object): Promise<{ ok: true; body: FormBody } | { ok: false; error: string }> {
  try {
    const response = await request(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const body = ((await response.json().catch(() => ({}))) ?? {}) as FormBody;
    if (response.ok && body.ok) return { ok: true, body };
    return { ok: false, error: body.error ?? 'generic' };
  } catch (error) {
    const { key } = toApiError(error);
    return { ok: false, error: key === 'network' || key === 'timeout' ? 'network' : 'generic' };
  }
}

/** Proposta di un evento (funzione `submitEvent`): diventa solo una bozza da pubblicare a mano. */
export async function submitEventProposal(proposal: EventProposal): Promise<EventProposalResult> {
  const result = await postForm('/submitEvent', proposal);
  return result.ok ? { ok: true, posterStored: result.body.posterStored !== false } : result;
}

/** Il sito oggi usa la chat (startConversation); la funzione resta pubblicata. */
export async function sendHostMessage(payload: HostMessagePayload): Promise<HostMessageResult> {
  const result = await postForm('/sendHostMessage', payload);
  return result.ok ? { ok: true } : result;
}

export async function sendSupportMessage(payload: SupportMessagePayload): Promise<HostMessageResult> {
  const result = await postForm('/sendSupportMessage', payload);
  return result.ok ? { ok: true } : result;
}
