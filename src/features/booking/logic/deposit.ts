// La pagina della caparra: cosa mostrare e cosa si copia. L'app non incassa nulla.
import type { DepositInstructions, DepositPaymentData } from '@/site/firebaseTypes';

export type DepositView =
  | { kind: 'instructions'; instructions: DepositInstructions }
  | { kind: 'confirmed' | 'awaitingHost' | 'closed' };

/** Come DepositPayment del sito: IBAN e PayPal solo finché la caparra è attesa. */
export function depositView({ status, instructions }: DepositPaymentData): DepositView {
  if (status === 'pending_payment' && instructions) return { kind: 'instructions', instructions };
  if (status === 'confirmed') return { kind: 'confirmed' };
  if (status === 'awaiting_confirmation') return { kind: 'awaitingHost' };
  return { kind: 'closed' };
}

export const ibanForCopy = (iban: string) => iban.replace(/\s/g, '');

/** A gruppi di quattro, come sugli estratti conto: si rilegge senza perdere il segno. */
export const ibanForDisplay = (iban: string) => ibanForCopy(iban).replace(/(.{4})(?=.)/g, '$1 ');

export const amountForCopy = (amount: number) => amount.toFixed(2);

/** Il link PayPal.me lo scrive l'host: si apre solo se è una pagina web protetta. */
export function safePaymentUrl(url: string | null): string | null {
  return url && /^https:\/\//i.test(url) ? url : null;
}
