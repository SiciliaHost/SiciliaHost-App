// Area A: quali sezioni ha la scheda di una casa, cosa contengono, e le pagine di zona.
import { capGuests, houseSections, languageNames, quickFacts, ruleGroups, sleepingPlan, stayPreview } from '@/features/explore/house';
import { findZone, relatedZones } from '@/features/explore/zonePages';

import { makeProperty } from './explore-fixtures';

describe('sezioni della scheda', () => {
  it('una casa con poche informazioni ha solo ciò che ha qualcosa dentro', () => {
    const bare = makeProperty({ amenities: [], publicArea: undefined });
    expect(houseSections(bare)).toEqual(['overview', 'availability', 'rules', 'host']);
  });

  it('una casa completa le ha tutte, nell’ordine del menu', () => {
    const full = makeProperty({
      bedrooms: 2,
      services: [{ key: 'wifi', category: 'work' }],
      nearby: [{ type: 'sea', minutes: 5, mode: 'walk' }],
    });
    expect(houseSections(full)).toEqual(['overview', 'sleeping', 'services', 'availability', 'rules', 'nearby', 'host', 'location']);
  });

  it('i servizi bastano come elenco semplice, i trasporti bastano per i dintorni', () => {
    const sections = houseSections(makeProperty({ amenities: ['wifi'], transportNote: { it: 'Bus 101' } }));
    expect(sections).toContain('services');
    expect(sections).toContain('nearby');
  });

  it('le sole coordinate esatte non creano la mappa', () => {
    const exactOnly = makeProperty({ publicArea: undefined, coordinates: { lat: 38.2, lng: 13.4 } });
    expect(houseSections(exactOnly)).not.toContain('location');
  });
});

describe('la casa in breve', () => {
  it('mostra solo i dati presenti', () => {
    expect(quickFacts(makeProperty())).toEqual([]);
    const facts = quickFacts(
      makeProperty({ maxGuests: 4, bedrooms: 2, sizeSqm: 60, rules: { pets: 'allowed' }, access: { parking: 'private' } })
    );
    expect(facts.map((f) => f.message)).toEqual([
      { key: 'guests', values: { count: 4 } },
      { key: 'bedrooms', values: { count: 2 } },
      { key: 'size', values: { size: 60 } },
      { key: 'petsAllowed' },
      { key: 'privateParking' },
    ]);
  });
});

describe('regole', () => {
  it('le condizioni valgono per ogni casa', () => {
    const [terms, ...others] = ruleGroups(makeProperty({ cleaningFee: 0 }), 'it');
    expect(others).toEqual([]);
    expect(terms.id).toBe('terms');
    expect(terms.items.map((i) => i.id)).toEqual(['cancellation', 'payment', 'confirmation']);
    expect(terms.items[0].body).toEqual([{ key: 'cancellationBody', values: { days: 15 } }]);
    expect(terms.items[1].body).toEqual([{ key: 'paymentDeposit', values: { percent: 30 } }]);
  });

  it('orari, regole della casa, costi e accesso', () => {
    const groups = ruleGroups(
      makeProperty({
        maxGuests: 4,
        checkInTime: '15:00',
        checkOutTime: '10:00',
        rules: { smoking: 'not_allowed', quietHours: '23:00-08:00', minAge: 18, note: { it: 'Niente feste.', en: 'No parties.' } },
        fees: { touristTax: { perPersonPerNight: 2, maxNights: 4, exemptUnderAge: 12 } },
        access: { floor: 0, elevator: false, parking: 'street', checkInType: 'keybox', checkInNote: { it: 'Cassetta a sinistra' } },
      }),
      'en'
    );
    expect(groups.map((g) => g.id)).toEqual(['terms', 'house', 'fees', 'access']);
    expect(groups[0].items[0]).toMatchObject({
      id: 'times',
      body: [
        { key: 'checkInFrom', values: { time: '15:00' } },
        { key: 'checkOutBy', values: { time: '10:00' } },
      ],
    });
    const house = groups[1];
    expect(house.footnote).toBe('No parties.');
    expect(house.items.find((i) => i.id === 'quietHours')?.body).toEqual([{ key: 'house.quietHours.body', values: { from: '23:00', to: '08:00' } }]);
    expect(groups[2].items.map((i) => i.id)).toEqual(['touristTax', 'cleaning']);
    expect(groups[2].items[0].extra).toEqual([
      { key: 'fees.touristTaxMaxNights', values: { nights: 4 } },
      { key: 'fees.touristTaxExempt', values: { age: 12 } },
    ]);
    expect(groups[3].items.find((i) => i.id === 'floor')?.body).toEqual([{ key: 'access.floorGround' }]);
    expect(groups[3].items.find((i) => i.id === 'checkInType')).toMatchObject({ body: [{ key: 'access.checkIn.keybox' }], note: 'Cassetta a sinistra' });
  });

  it('una nota senza regole tiene il gruppo della casa', () => {
    const groups = ruleGroups(makeProperty({ rules: { note: { it: 'Citofonare.' } } }), 'it');
    expect(groups.find((g) => g.id === 'house')).toMatchObject({ items: [], footnote: 'Citofonare.' });
  });
});

describe('camere e letti', () => {
  it('numera le camere, il resto solo se più d’uno, e la culla resta a parte', () => {
    const plan = sleepingPlan(
      makeProperty({
        sleepingArrangements: [
          { kind: 'bedroom', beds: [{ type: 'double', count: 1 }, { type: 'crib', count: 1 }] },
          { kind: 'living_room', beds: [{ type: 'sofa_bed', count: 1 }] },
          { kind: 'other', beds: [{ type: 'crib', count: 1 }] },
        ],
      })
    );
    expect(plan.cribs).toBe(2);
    expect(plan.rooms.map((r) => r.name)).toEqual([
      { key: 'room.bedroomNumbered', values: { n: 1 } },
      { key: 'room.living_room' },
    ]);
    expect(plan.rooms[0].beds).toEqual([{ type: 'double', count: 1 }]);
    expect(plan.summary).toEqual([]);
  });

  it('senza disposizione ripiega sui totali', () => {
    expect(sleepingPlan(makeProperty({ bedrooms: 2, beds: 3, maxGuests: 4 })).summary).toEqual([
      { key: 'summaryBedrooms', values: { count: 2 } },
      { key: 'summaryBeds', values: { count: 3 } },
      { key: 'summaryGuests', values: { count: 4 } },
    ]);
  });
});

describe('ospiti, lingue e anteprima', () => {
  it('limita gli ospiti alla capienza', () => {
    expect(capGuests(8, 4)).toBe(4);
    expect(capGuests(2, 4)).toBe(2);
    expect(capGuests(undefined, 4)).toBeUndefined();
    expect(capGuests(8, undefined)).toBe(8);
  });

  it('i nomi delle lingue ripiegano sui codici dove Intl.DisplayNames manca', () => {
    const native = Intl.DisplayNames;
    expect(languageNames(['it', 'en'], 'it')).toBe('italiano, inglese');
    try {
      (Intl as { DisplayNames?: unknown }).DisplayNames = undefined;
      expect(languageNames(['it', 'en'], 'it')).toBe('IT, EN');
    } finally {
      (Intl as { DisplayNames?: unknown }).DisplayNames = native;
    }
    // Un codice che il motore rifiuta non deve rompere la scheda.
    expect(languageNames(['??'], 'it')).toBe('??');
  });

  it('l’anteprima del prezzo esiste solo con tutte e due le date', () => {
    const house = makeProperty({ basePricePerNight: 80, cleaningFee: 30 });
    expect(stayPreview(house, { checkIn: '2026-12-10' })).toBeNull();
    expect(stayPreview(house, { checkIn: '2026-12-10', checkOut: '2026-12-13' })).toMatchObject({ nights: 3, total: 270 });
  });
});

describe('zone', () => {
  const properties = [
    makeProperty({ id: 'k', zone: 'Palermo — Kalsa' }),
    makeProperty({ id: 'p', zone: 'Palermo — Politeama' }),
    makeProperty({ id: 'm', zone: 'Mondello' }),
  ];

  it('trova la città con tutte le sue case e il quartiere con le proprie', () => {
    expect(findZone(properties, 'palermo')?.properties.map((p) => p.id)).toEqual(['k', 'p']);
    expect(findZone(properties, 'palermo-kalsa')?.properties.map((p) => p.id)).toEqual(['k']);
  });

  it('uno slug sconosciuto non esiste', () => {
    expect(findZone(properties, 'milano')).toBeNull();
  });

  it('le altre zone cominciano dalla stessa città e non comprendono quella aperta', () => {
    const found = findZone(properties, 'palermo-politeama')!;
    expect(relatedZones(found.zones, found.zone).map((z) => z.slug)).toEqual(['palermo', 'palermo-kalsa', 'mondello']);
  });
});
