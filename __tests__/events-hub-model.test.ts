import { checkoutState, excerpt, hubContacts, stayDateAtNoon, visibleSections } from '@/features/events/hub/hubModel';

import { makeHub, makePendingHub } from './fixtures/events';

describe('sezioni del Guest Hub', () => {
  it('con tutti i dati ci sono tutte, nell’ordine del menu', () => {
    expect(visibleSections(makeHub())).toEqual(['wifi', 'arrival', 'address', 'rules', 'tips', 'contacts', 'events']);
  });

  it('senza dati i riquadri non compaiono: resta solo arrivo e partenza', () => {
    expect(visibleSections(makePendingHub())).toEqual(['arrival']);
  });

  it('un Wi-Fi senza nome di rete non fa un riquadro vuoto', () => {
    const hub = makeHub();
    hub.property.wifiInfo = { ssid: '  ', password: '' };
    expect(visibleSections(hub)).not.toContain('wifi');
  });

  it('bastano le sole coordinate per «Indirizzo e mappa»', () => {
    const hub = makePendingHub();
    hub.property.coordinates = { lat: 38.1, lng: 13.3 };
    expect(visibleSections(hub)).toContain('address');
  });
});

describe('contatti', () => {
  it('prima l’host del server, poi il referente della casa', () => {
    expect(hubContacts(makeHub())).toEqual([
      {
        kind: 'host',
        name: 'Persona Ospitante',
        phone: '+39 000 000 0000',
        callUrl: 'tel:+390000000000',
        whatsappUrl: 'https://wa.me/390000000000',
      },
      { kind: 'manager', name: 'Persona Gestore', phone: '+39 000 111 2222', callUrl: 'tel:+390001112222', whatsappUrl: null },
    ]);
  });

  it('link del server di forma inattesa non si aprono', () => {
    const hub = makeHub();
    hub.property.managerContact = undefined;
    hub.hostContact = { name: null, phone: null, phoneUrl: 'https://male.example', whatsapp: null, whatsappUrl: 'javascript:1' };
    expect(hubContacts(hub)).toEqual([]);
    expect(visibleSections(hub)).not.toContain('contacts');
  });

  it('lo stesso numero non compare due volte', () => {
    const hub = makeHub();
    hub.property.managerContact = { name: 'Persona Gestore', phone: '+39 000 000 0000' };
    expect(hubContacts(hub)).toHaveLength(1);
  });
});

describe('date del soggiorno', () => {
  it('una data semplice si legge a mezzogiorno, così il fuso non la sposta', () => {
    expect(stayDateAtNoon('2026-12-04').toISOString()).toBe('2026-12-04T12:00:00.000Z');
  });

  it.each([
    [new Date(2026, 11, 9), { kind: 'past' }],
    [new Date(2026, 11, 8, 23, 0), { kind: 'today' }],
    [new Date(2026, 11, 7), { kind: 'tomorrow' }],
    [new Date(2026, 11, 4), { kind: 'days', days: 4 }],
  ])('conto alla rovescia del check-out al %s', (now, expected) => {
    expect(checkoutState('2026-12-08', now)).toEqual(expected);
  });
});

describe('excerpt', () => {
  it('prende la prima riga e la accorcia a parole intere', () => {
    expect(excerpt('Silenzio dopo le 23.\nNiente feste.', 80)).toBe('Silenzio dopo le 23.');
    expect(excerpt('uno due tre quattro cinque', 12)).toBe('uno due tre…');
    expect(excerpt('', 12)).toBe('');
  });
});
