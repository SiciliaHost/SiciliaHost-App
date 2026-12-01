// Che cosa mostra il Guest Hub, a partire dai dati del server. Logica pura. Il server omette
// indirizzo, Wi-Fi e recapiti se la prenotazione non è confermata: un riquadro senza dati non
// compare.
import { daysUntilCheckout } from '@/site/checkoutCountdown';
import type { GuestHubData } from '@/site/firebaseTypes';

import { safePhoneUrl, safeWhatsappUrl, telUrlFromNumber } from '../links';

export const HUB_SECTIONS = ['wifi', 'arrival', 'address', 'rules', 'tips', 'contacts', 'events'] as const;
export type HubSectionKey = (typeof HUB_SECTIONS)[number];

export interface HubContact {
  /** `host`: il proprietario; `manager`: il referente indicato per la casa. */
  kind: 'host' | 'manager';
  name: string | null;
  phone: string | null;
  callUrl: string | null;
  whatsappUrl: string | null;
}

const digits = (value: string | null | undefined) => (value ?? '').replace(/\D/g, '');

export function hubContacts({ hostContact, property }: GuestHubData): HubContact[] {
  const contacts: HubContact[] = [];
  if (hostContact) {
    const callUrl = safePhoneUrl(hostContact.phoneUrl);
    const whatsappUrl = safeWhatsappUrl(hostContact.whatsappUrl);
    if (callUrl || whatsappUrl) {
      contacts.push({ kind: 'host', name: hostContact.name, phone: hostContact.phone, callUrl, whatsappUrl });
    }
  }
  const manager = property.managerContact;
  if (manager?.phone) {
    const callUrl = telUrlFromNumber(manager.phone);
    const known = contacts.some((c) => digits(c.callUrl) === digits(manager.phone));
    if (callUrl && !known) {
      contacts.push({ kind: 'manager', name: manager.name || null, phone: manager.phone, callUrl, whatsappUrl: null });
    }
  }
  return contacts;
}

export function visibleSections(data: GuestHubData): HubSectionKey[] {
  const { property, eventsDuringStay } = data;
  const present: Record<HubSectionKey, boolean> = {
    wifi: !!property.wifiInfo?.ssid.trim(),
    arrival: true, // le date ci sono sempre
    address: !!property.address || !!property.coordinates,
    rules: !!property.houseRules?.it,
    tips: !!property.localTips?.it,
    contacts: hubContacts(data).length > 0,
    events: eventsDuringStay.length > 0,
  };
  return HUB_SECTIONS.filter((key) => present[key]);
}

/** «2026-12-04» è un giorno, non un istante: a mezzogiorno nessun fuso lo sposta. */
export const stayDateAtNoon = (iso: string) => new Date(`${iso}T12:00:00Z`);

export type CheckoutState = { kind: 'past' } | { kind: 'today' } | { kind: 'tomorrow' } | { kind: 'days'; days: number };

export function checkoutState(checkOut: string, now: Date): CheckoutState {
  const days = daysUntilCheckout(checkOut, now);
  if (days < 0) return { kind: 'past' };
  if (days === 0) return { kind: 'today' };
  if (days === 1) return { kind: 'tomorrow' };
  return { kind: 'days', days };
}

/** La prima riga di un testo, accorciata a parole intere: l'anteprima di un riquadro. */
export function excerpt(text: string, max = 80): string {
  const line = text.trim().split('\n')[0]?.trim() ?? '';
  if (line.length <= max) return line;
  const cut = line.slice(0, max + 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), 1)).trimEnd()}…`;
}
