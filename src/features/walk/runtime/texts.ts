// Le frasi della guida fuori da React (notifiche, voce, servizio) e nella schermata: stesse chiavi di
// `walk.<lingua>.json`. Mai coordinate nei testi: solo nomi di strade e di tappe, e distanze.
import { createTranslator } from 'use-intl';

import type { AppLanguage } from '@/i18n/languages';
import { getMessages } from '@/i18n/messages';

import { roundMeters, type Instruction } from './instruction';

export type WalkTranslate = (key: string, values?: Record<string, string | number>) => string;

const cache = new Map<AppLanguage, WalkTranslate>();

export function walkT(language: AppLanguage): WalkTranslate {
  let t = cache.get(language);
  if (!t) {
    t = createTranslator({ locale: language, messages: getMessages(language), namespace: 'app.walk' as never }) as unknown as WalkTranslate;
    cache.set(language, t);
  }
  return t;
}

/** «gira a destra in Via Maqueda»: l'azione, senza distanza e con l'iniziale minuscola. */
export function actionText(t: WalkTranslate, { maneuver, street, name }: Omit<Instruction, 'meters'>): string {
  if (maneuver === 'arrive') return t('turn.arrive', { name: name ?? '' });
  return t(`turn.${maneuver}`, { hasStreet: street ? 'yes' : 'no', street: street ?? '' });
}

export const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/** La frase intera: «Fra 40 metri gira a destra in Via Maqueda». Senza metri: solo l'azione. */
export function sentence(t: WalkTranslate, instruction: Instruction): string {
  const action = actionText(t, instruction);
  return instruction.meters === null ? capitalize(action) : t('in', { meters: roundMeters(instruction.meters), action });
}
