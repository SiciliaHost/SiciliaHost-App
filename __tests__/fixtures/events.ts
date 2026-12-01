// Dati di prova dell'area D. TUTTO inventato: nessun Wi-Fi, indirizzo o telefono vero.
import type { PublicEvent, PublicEventDetail } from '@/site/api';
import type { GuestHubData } from '@/site/firebaseTypes';

export function makeEvent(patch: Partial<PublicEvent> = {}): PublicEvent {
  return {
    id: 'ev-1',
    title: { it: 'Festa di prova', en: 'Test party' },
    description: { it: 'Una serata inventata per i test, con musica e banchi.' },
    venueName: 'Piazza Immaginaria',
    address: 'Via di Prova 1, Palermo',
    startAt: Date.parse('2026-12-10T20:00:00+01:00'),
    endAt: Date.parse('2026-12-10T23:00:00+01:00'),
    genres: ['musica'],
    ...patch,
  };
}

export function makeEventDetail(patch: Partial<PublicEventDetail> = {}): PublicEventDetail {
  return { ...makeEvent(), ...patch };
}

export function makeHub(): GuestHubData {
  return {
    booking: { checkIn: '2026-12-04', checkOut: '2026-12-08', language: 'it' },
    property: {
      title: { it: 'Casa Esempio', en: 'Example House' },
      description: { it: 'Una casa che esiste solo nei test.' },
      zone: 'Palermo — Zona Finta',
      address: 'Via di Prova 1, Palermo',
      coordinates: { lat: 38.1, lng: 13.3 },
      wifiInfo: { ssid: 'rete-di-prova', password: 'password-inventata' },
      houseRules: { it: 'Silenzio dopo le 23.\nNiente feste.' },
      managerContact: { name: 'Persona Gestore', phone: '+39 000 111 2222' },
      localTips: { it: 'Il forno all’angolo apre presto.' },
      departureChecklist: { it: 'Lascia le chiavi sul tavolo.' },
    },
    eventsDuringStay: [makeEvent()],
    hostContact: {
      name: 'Persona Ospitante',
      phone: '+39 000 000 0000',
      phoneUrl: 'tel:+390000000000',
      whatsapp: '+39 000 000 0000',
      whatsappUrl: 'https://wa.me/390000000000',
    },
  };
}

/** Prenotazione non ancora confermata: il server omette indirizzo, Wi-Fi e recapiti. */
export function makePendingHub(): GuestHubData {
  const { booking, property } = makeHub();
  return {
    booking,
    property: { title: property.title, description: property.description, zone: property.zone },
    eventsDuringStay: [],
  };
}
