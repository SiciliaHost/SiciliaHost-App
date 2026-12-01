import { ITINERARIES, MUSEUM_BY_ID, MUSEUM_PLACES } from '@/features/guide/worlds/musei/data';
import { filterPlaces, freeToday, nextFirstSunday, planItinerary, placesWithFreeFirstSunday, sortForNow } from '@/features/guide/worlds/musei/logic';

const at = (iso: string) => new Date(iso);
const ids = (places: { id: string }[]) => places.map((p) => p.id);

describe('luoghi di cultura: dati', () => {
  it('ogni luogo ha id unico, fonte https, data di verifica e coordinate da Wikidata dentro Palermo/Monreale', () => {
    expect(new Set(ids(MUSEUM_PLACES)).size).toBe(MUSEUM_PLACES.length);
    for (const place of MUSEUM_PLACES) {
      expect(place.source).toMatch(/^https:\/\//);
      expect(place.verifiedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(place.coordinatesSource).toMatch(/^https:\/\/www\.wikidata\.org\/wiki\/Q\d+$/);
      // Palermo (con Monreale a sud-ovest e la Favorita a nord).
      expect(place.coordinates.lat).toBeGreaterThan(38.06);
      expect(place.coordinates.lat).toBeLessThan(38.19);
      expect(place.coordinates.lng).toBeGreaterThan(13.27);
      expect(place.coordinates.lng).toBeLessThan(13.41);
      for (const url of [place.officialUrl, place.ticketUrl, ...(place.areas ?? []).map((a) => a.ticketUrl)]) if (url) expect(url).toMatch(/^https:\/\//);
      for (const more of place.moreSources ?? []) expect(more.source).toMatch(/^https:\/\//);
    }
  });

  it('i componenti UNESCO sono quelli di Palermo e Monreale; la Cuba non c’è e il chiostro non è marcato', () => {
    expect(ids(MUSEUM_PLACES.filter((p) => p.unesco)).sort()).toEqual(
      ['cattedrale', 'martorana', 'monreale-duomo', 'palazzo-normanni', 'ponte-ammiraglio', 'san-cataldo', 'san-giovanni-eremiti', 'zisa'].sort()
    );
  });

  it('i prezzi sono numeri positivi e le fasce hanno HH:MM', () => {
    const time = /^\d{2}:\d{2}$/;
    const check = (schedule: (typeof MUSEUM_PLACES)[number]['schedule']) => {
      for (const period of schedule.periods) {
        for (const slots of Object.values(period.hours)) {
          for (const s of slots ?? []) {
            expect(s.from).toMatch(time);
            expect(s.to).toMatch(time);
            expect(s.from < s.to).toBe(true);
            if (s.lastEntry) expect(s.lastEntry).toMatch(time);
            if (s.lastEntry) expect(s.lastEntry >= s.from && s.lastEntry < s.to).toBe(true);
          }
        }
      }
    };
    for (const place of MUSEUM_PLACES) {
      check(place.schedule);
      for (const area of place.areas ?? []) check(area.schedule);
      for (const price of [place.price, ...(place.areas ?? []).map((a) => a.price)]) {
        if (price.kind === 'paid') {
          expect(price.fullEur).toBeGreaterThan(0);
          if (price.altEur) expect(price.altEur).toBeGreaterThan(0);
        }
        if (price.kind === 'range') expect(price.fromEur).toBeLessThan(price.toEur);
      }
    }
  });

  it('i luoghi regionali e comunali con la prima domenica gratuita sono quelli della fonte', () => {
    expect(ids(placesWithFreeFirstSunday(MUSEUM_PLACES)).sort()).toEqual(
      ['abatellis', 'gam', 'marionette', 'palazzina-cinese', 'salinas', 'san-giovanni-eremiti', 'zisa'].sort()
    );
    // Il Duomo di Monreale non ha la regola; il suo chiostro sì.
    expect(MUSEUM_BY_ID['monreale-duomo'].schedule.firstSunday).toBeUndefined();
    expect(MUSEUM_BY_ID['monreale-duomo'].areas?.[0].schedule.firstSunday).toBeDefined();
  });
});

describe('luoghi di cultura: filtri e domenica gratuita', () => {
  const tuesdayNoon = at('2026-12-01T12:00:00+01:00');

  it('i filtri per categoria e UNESCO', () => {
    expect(filterPlaces(MUSEUM_PLACES, 'all')).toHaveLength(MUSEUM_PLACES.length);
    expect(ids(filterPlaces(MUSEUM_PLACES, 'church'))).toEqual(expect.arrayContaining(['cattedrale', 'martorana', 'san-cataldo']));
    expect(filterPlaces(MUSEUM_PLACES, 'museum').every((p) => p.category === 'museum')).toBe(true);
    expect(filterPlaces(MUSEUM_PLACES, 'unesco').every((p) => p.unesco)).toBe(true);
  });

  it('«aperti ora» il martedì 1 dicembre a mezzogiorno: la Palazzina Cinese (9–13 mar–gio) sì, il Teatro sì; le catacombe sì; la domenica no', () => {
    const open = ids(filterPlaces(MUSEUM_PLACES, 'all', { openNowAt: tuesdayNoon }));
    expect(open).toEqual(expect.arrayContaining(['palazzina-cinese', 'teatro-massimo', 'catacombe-cappuccini', 'quattro-canti']));
    // Alle 13:30 la Palazzina Cinese ha chiuso.
    expect(ids(filterPlaces(MUSEUM_PLACES, 'all', { openNowAt: at('2026-12-01T13:30:00+01:00') }))).not.toContain('palazzina-cinese');
  });

  it('prima domenica di dicembre (6): gratuiti e con prenotazione alla Zisa', () => {
    expect(freeToday(MUSEUM_BY_ID.salinas.schedule, '2026-12-06')).toEqual({ free: true, needsBooking: false });
    expect(freeToday(MUSEUM_BY_ID.zisa.schedule, '2026-12-06')).toEqual({ free: true, needsBooking: true });
    expect(freeToday(MUSEUM_BY_ID.salinas.schedule, '2026-12-13')).toBeNull();
    expect(freeToday(MUSEUM_BY_ID['teatro-massimo'].schedule, '2026-12-06')).toBeNull();
    expect(freeToday(MUSEUM_BY_ID['palazzo-normanni'].schedule, '2026-12-06')).toBeNull();
  });

  it('la prossima prima domenica', () => {
    expect(nextFirstSunday('2026-12-01')).toBe('2026-12-06');
    expect(nextFirstSunday('2026-12-06')).toBe('2026-12-06');
    expect(nextFirstSunday('2026-12-07')).toBe('2027-01-03');
  });

  it('l’ordine «adesso»: aperti prima, i luoghi da verificare in fondo', () => {
    const christmas = sortForNow(MUSEUM_PLACES, at('2026-12-25T10:00:00+01:00'));
    expect(christmas.at(-1)?.id).not.toBe('quattro-canti');
    const quattro = christmas.findIndex((p) => p.id === 'quattro-canti');
    const abatellis = christmas.findIndex((p) => p.id === 'abatellis');
    expect(quattro).toBeLessThan(abatellis);
  });
});

describe('itinerari a piedi', () => {
  it('le tappe esistono, le distanze sono in linea d’aria e plausibili per un giro a piedi', () => {
    for (const itinerary of ITINERARIES) {
      const plan = planItinerary(itinerary, at('2026-12-01T10:00:00+01:00'));
      expect(plan.stops).toHaveLength(itinerary.stops.length);
      expect(plan.stops[0].kmFromPrevious).toBeNull();
      expect(plan.totalKm).toBeGreaterThan(0.5);
      expect(plan.totalKm).toBeLessThan(5);
    }
  });

  it('il giro arabo-normanno tocca solo luoghi UNESCO o il crocevia dei Quattro Canti', () => {
    const arab = ITINERARIES.find((i) => i.id === 'arabo-normanno')!;
    expect(arab.stops.filter((id) => !MUSEUM_BY_ID[id].unesco)).toEqual(['quattro-canti']);
  });

  it('di notte le tappe chiuse si contano', () => {
    const plan = planItinerary(ITINERARIES[0], at('2026-12-01T22:00:00+01:00'));
    expect(plan.closedCount).toBe(plan.stops.length - 1); // restano solo i Quattro Canti
  });
});
