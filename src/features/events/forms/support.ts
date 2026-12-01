// Il modulo di assistenza (sendSupportMessage). Il sorgente della funzione non è ancora nel ramo
// pubblicato del sito: i limiti sono quelli del modulo gemello «scrivi all'host»
// (functions/src/host/hostMessage.ts) e ogni codice sconosciuto dà il messaggio generico.
import type { SupportMessagePayload } from '@/api';
import type { AppLanguage } from '@/site/firebaseTypes';

import { isEmail } from './validation';

export const SUPPORT_LIMITS = { name: 80, email: 200, messageMin: 10, messageMax: 2000 } as const;

export interface SupportDraft {
  name: string;
  email: string;
  message: string;
}

export type SupportField = keyof SupportDraft;
export type SupportErrors = Partial<Record<SupportField, SupportField>>;

export function validateSupport({ name, email, message }: SupportDraft): SupportErrors {
  const errors: SupportErrors = {};
  if (!name.trim() || name.trim().length > SUPPORT_LIMITS.name) errors.name = 'name';
  if (!isEmail(email, SUPPORT_LIMITS.email)) errors.email = 'email';
  const length = message.trim().length;
  if (length < SUPPORT_LIMITS.messageMin || length > SUPPORT_LIMITS.messageMax) errors.message = 'message';
  return errors;
}

export function toSupportPayload(draft: SupportDraft, language: AppLanguage): SupportMessagePayload {
  return {
    name: draft.name.trim(),
    email: draft.email.trim(),
    message: draft.message.trim(),
    language,
    website: '', // campo trappola: dall'app è sempre vuoto
  };
}

const FIELD_OF: Record<string, SupportField> = {
  name: 'name',
  invalid_name: 'name',
  email: 'email',
  invalid_email: 'email',
  message: 'message',
  invalid_message: 'message',
};
const OTHER_CODES = ['rate_limited', 'send_failed'];

export const supportServerField = (code: string): SupportField | null =>
  Object.hasOwn(FIELD_OF, code) ? FIELD_OF[code] : null;

export function supportErrorKey(code: string): string {
  if (code === 'network') return 'app.core.errors.network';
  const name = supportServerField(code) ?? (OTHER_CODES.includes(code) ? code : 'generic');
  return `app.events.support.errors.${name}`;
}
