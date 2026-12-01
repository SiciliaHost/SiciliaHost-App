import { ALWAYS_OPEN, everyDay, formatMinutes, isOpenNow, nextOpening, openStatus, romeInstant, toMinutes } from '@/features/guide/hours';
import type { WeeklyHours } from '@/features/guide/model';

// 2026-12-01 è un martedì; a dicembre Roma è UTC+1, a luglio UTC+2.
const at = (iso: string) => new Date(iso);

const SHOP: WeeklyHours = {
  ...everyDay([
    { from: '09:00', to: '13:00' },
    { from: '16:00', to: '19:00' },
  ]),
  sun: [],
};
const CLUB: WeeklyHours = { fri: [{ from: '22:00', to: '02:00' }] };

describe('romeInstant', () => {
  it('converte in ora di Roma (inverno)', () => {
    expect(romeInstant(at('2026-12-01T18:30:00Z'))).toEqual({ weekday: 'tue', minutes: 19 * 60 + 30, date: '2026-12-01' });
  });
  it('passa al giorno dopo a mezzanotte di Roma (estate, UTC+2)', () => {
    expect(romeInstant(at('2026-07-15T22:30:00Z'))).toEqual({ weekday: 'thu', minutes: 30, date: '2026-07-16' });
  });
  it('la domenica è sun, il lunedì mon', () => {
    expect(romeInstant(at('2026-12-06T10:00:00Z')).weekday).toBe('sun');
    expect(romeInstant(at('2026-12-07T10:00:00Z')).weekday).toBe('mon');
  });
  it('toMinutes e formatMinutes sono uno l’inverso dell’altro', () => {
    expect(toMinutes('09:05')).toBe(545);
    expect(toMinutes('boh')).toBeNaN();
    expect(formatMinutes(545)).toBe('09:05');
    expect(formatMinutes(1440)).toBe('00:00');
  });
});

describe('isOpenNow', () => {
  it('aperto dentro la fascia, chiuso nella pausa e a fine giornata', () => {
    expect(isOpenNow(SHOP, at('2026-12-01T09:00:00Z'))).toBe(true); // 10:00
    expect(isOpenNow(SHOP, at('2026-12-01T13:30:00Z'))).toBe(false); // 14:30
    expect(isOpenNow(SHOP, at('2026-12-01T18:00:00Z'))).toBe(false); // 19:00 esatte: chiuso
  });
  it('l’apertura è inclusa, la chiusura no', () => {
    expect(isOpenNow(SHOP, at('2026-12-01T08:00:00Z'))).toBe(true); // 09:00
    expect(isOpenNow(SHOP, at('2026-12-01T12:00:00Z'))).toBe(false); // 13:00
  });
  it('un giorno vuoto è chiuso', () => {
    expect(isOpenNow(SHOP, at('2026-12-06T10:00:00Z'))).toBe(false);
  });
  it('una fascia che passa la mezzanotte vale anche il giorno dopo', () => {
    expect(isOpenNow(CLUB, at('2026-12-04T22:30:00Z'))).toBe(true); // ven 23:30
    expect(isOpenNow(CLUB, at('2026-12-05T00:30:00Z'))).toBe(true); // sab 01:30
    expect(isOpenNow(CLUB, at('2026-12-05T02:30:00Z'))).toBe(false); // sab 03:30
    expect(isOpenNow(CLUB, at('2026-12-03T22:30:00Z'))).toBe(false); // gio 23:30
  });
  it('senza orari noti non decide: i giorni mancanti sono chiusi', () => {
    expect(isOpenNow({}, at('2026-12-01T09:00:00Z'))).toBe(false);
  });
});

describe('nextOpening', () => {
  it('oggi, dopo la pausa', () => {
    expect(nextOpening(SHOP, at('2026-12-01T13:30:00Z'))).toEqual({ daysAhead: 0, weekday: 'tue', time: '16:00' });
  });
  it('domani mattina a negozio chiuso', () => {
    expect(nextOpening(SHOP, at('2026-12-01T18:30:00Z'))).toEqual({ daysAhead: 1, weekday: 'wed', time: '09:00' });
  });
  it('salta la domenica', () => {
    expect(nextOpening(SHOP, at('2026-12-05T18:30:00Z'))).toEqual({ daysAhead: 2, weekday: 'mon', time: '09:00' });
  });
  it('lo stesso giorno della settimana dopo', () => {
    expect(nextOpening(CLUB, at('2026-12-04T22:30:00Z'))).toEqual({ daysAhead: 7, weekday: 'fri', time: '22:00' });
  });
  it('null senza nessuna fascia', () => {
    expect(nextOpening({}, at('2026-12-01T09:00:00Z'))).toBeNull();
  });
});

describe('openStatus', () => {
  it('aperto: fino a quando', () => {
    expect(openStatus(SHOP, at('2026-12-01T09:00:00Z'))).toEqual({ state: 'open', until: '13:00' });
  });
  it('la fascia notturna chiude all’ora del giorno dopo', () => {
    expect(openStatus(CLUB, at('2026-12-04T22:30:00Z'))).toEqual({ state: 'open', until: '02:00' });
  });
  it('chiuso: la prossima apertura', () => {
    expect(openStatus(SHOP, at('2026-12-01T18:30:00Z'))).toEqual({ state: 'closed', next: { daysAhead: 1, weekday: 'wed', time: '09:00' } });
  });
  it('24 ore su 24 non chiude mai', () => {
    expect(openStatus(ALWAYS_OPEN, at('2026-12-01T09:00:00Z'))).toEqual({ state: 'open', until: null });
  });
  it('una fascia che finisce a mezzanotte e riprende il giorno dopo continua', () => {
    const hours: WeeklyHours = { tue: [{ from: '12:00', to: '24:00' }], wed: [{ from: '00:00', to: '03:00' }] };
    expect(openStatus(hours, at('2026-12-01T20:00:00Z'))).toEqual({ state: 'open', until: '03:00' });
  });
  it('chiude a mezzanotte se il giorno dopo non riapre', () => {
    const hours: WeeklyHours = { tue: [{ from: '12:00', to: '24:00' }] };
    expect(openStatus(hours, at('2026-12-01T20:00:00Z'))).toEqual({ state: 'open', until: '24:00' });
  });
});
