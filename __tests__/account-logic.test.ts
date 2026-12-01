import { ApiError } from '@/api/errors';
import {
  chatReducer,
  dayKind,
  initialChat,
  newConversationParams,
  sendErrorKey,
  startErrorKey,
  startInput,
  type ChatState,
} from '@/features/account/chat';
import { isoToDate } from '@/features/account/dates';
import { hubHref, isHubOpen, redeemErrorKey, splitStays, writeHostHref } from '@/features/account/stays';
import type { MyBooking } from '@/site/firebaseTypes';
import type { ChatMessage, ConversationView } from '@/site/messaging';

const booking = (id: string, checkIn: string, checkOut: string, status: MyBooking['status'] = 'confirmed'): MyBooking => ({
  id,
  propertyId: 'casa-1',
  property: { title: { it: 'Casa di prova' }, zone: 'Kalsa' },
  checkIn,
  checkOut,
  status,
});

describe('soggiorni', () => {
  const today = '2026-12-10';

  it('il Guest Hub si apre per un soggiorno confermato fino a 7 giorni dopo il check-out', () => {
    expect(isHubOpen(booking('a', '2026-12-01', '2026-12-03'), today)).toBe(true);
    expect(isHubOpen(booking('b', '2026-11-28', '2026-12-02'), today)).toBe(false);
    expect(isHubOpen(booking('c', '2027-01-01', '2027-01-05'), today)).toBe(true);
  });

  it.each(['pending_payment', 'awaiting_confirmation', 'conflict', 'cancelled'] as const)(
    'non si apre se lo stato è %s',
    (status) => {
      expect(isHubOpen(booking('a', '2026-12-11', '2026-12-13', status), today)).toBe(false);
    }
  );

  it('prima i soggiorni in arrivo dal più vicino, poi i passati e annullati dal più recente', () => {
    const { current, past } = splitStays(
      [
        booking('lontano', '2027-02-01', '2027-02-05'),
        booking('annullato', '2026-12-20', '2026-12-22', 'cancelled'),
        booking('vecchio', '2026-05-01', '2026-05-03'),
        booking('in-corso', '2026-12-08', '2026-12-10', 'pending_payment'),
        booking('recente', '2026-12-01', '2026-12-03'),
      ],
      today
    );
    expect(current.map((b) => b.id)).toEqual(['in-corso', 'lontano']);
    expect(past.map((b) => b.id)).toEqual(['annullato', 'recente', 'vecchio']);
  });

  it('i collegamenti codificano gli id', () => {
    expect(hubHref({ ...booking('a b', '2026-12-01', '2026-12-02') })).toBe('/hub/a%20b');
    expect(writeHostHref(booking('b&1', '2026-12-01', '2026-12-02'))).toBe('/messaggi/nuovo?casa=casa-1&prenotazione=b%261');
  });

  it('una data del server resta lo stesso giorno qualunque sia il fuso', () => {
    expect(isoToDate('2026-12-05').toISOString()).toBe('2026-12-05T12:00:00.000Z');
  });
});

const msg = (id: string, at: number, text = id, from: ChatMessage['from'] = 'host'): ChatMessage => ({
  id,
  at,
  text,
  from,
  context: null,
});
const conversation = { id: 'c1' } as ConversationView;
const ready = (messages: ChatMessage[] = []): ChatState => chatReducer(initialChat, { type: 'loaded', conversation, messages });
const queued = (state: ChatState, key: string, raw: string) =>
  chatReducer(state, { type: 'queued', item: { key, text: raw.trim(), raw, at: 100 } });

describe('chat', () => {
  it('carico e polling: i nuovi si aggiungono senza doppioni e in ordine', () => {
    const first = ready([msg('m1', 1)]);
    expect(first.status).toBe('ready');
    const next = chatReducer(first, { type: 'received', conversation, messages: [msg('m3', 3), msg('m1', 1), msg('m2', 2)] });
    expect(next.messages.map((m) => m.id)).toEqual(['m1', 'm2', 'm3']);
  });

  it('il primo carico fallito è un errore; un polling fallito non tocca la chat', () => {
    const error = new ApiError('network');
    expect(chatReducer(initialChat, { type: 'loadFailed', error })).toMatchObject({ status: 'error', error });
    expect(chatReducer(ready([msg('m1', 1)]), { type: 'loadFailed', error }).status).toBe('ready');
  });

  it('invio ottimista: il messaggio appare subito e il campo si svuota', () => {
    const typed = chatReducer(ready(), { type: 'draft', text: 'Ciao ' });
    const state = queued(typed, 'p1', 'Ciao ');
    expect(state.pending).toEqual([{ key: 'p1', text: 'Ciao', raw: 'Ciao ', at: 100 }]);
    expect(state.draft).toBe('');
    expect(state.sendError).toBeNull();
  });

  it('confermato: il messaggio del server prende il posto di quello in attesa', () => {
    const state = chatReducer(queued(ready(), 'p1', 'Ciao'), { type: 'sent', key: 'p1', message: msg('m9', 9, 'Ciao', 'guest') });
    expect(state.pending).toEqual([]);
    expect(state.messages.map((m) => m.id)).toEqual(['m9']);
  });

  it('rifiutato: sparisce e il testo torna davanti a ciò che si sta scrivendo', () => {
    const writing = chatReducer(queued(ready(), 'p1', 'Primo'), { type: 'draft', text: 'Secondo' });
    const state = chatReducer(writing, { type: 'failed', key: 'p1', errorKey: 'send' });
    expect(state.pending).toEqual([]);
    expect(state.draft).toBe('Primo\nSecondo');
    expect(state.sendError).toBe('send');
  });

  it('rifiutato con campo vuoto: il testo torna com’era', () => {
    const state = chatReducer(queued(ready(), 'p1', 'Primo'), { type: 'failed', key: 'p1', errorKey: 'rate' });
    expect(state.draft).toBe('Primo');
  });

  it('cambiando conversazione si riparte da zero', () => {
    expect(chatReducer(queued(ready([msg('m1', 1)]), 'p1', 'x'), { type: 'reset' })).toEqual(initialChat);
  });

  it('scrivere di nuovo toglie l’errore', () => {
    const state = chatReducer(ready(), { type: 'invalid', problem: 'empty' });
    expect(state.sendError).toBe('empty');
    expect(chatReducer(state, { type: 'draft', text: 'a' }).sendError).toBeNull();
  });

  it('chiavi d’errore dell’invio', () => {
    expect(sendErrorKey(new ApiError('rate-limited'))).toBe('rate');
    expect(sendErrorKey(new ApiError('network'))).toBe('send');
  });

  it.each([
    ['own-property', 'ownProperty'],
    ['rate-limited', 'rate'],
    ['not-found', 'unavailable'],
    ['permission-denied', 'verify'],
    ['email-not-verified', 'verify'],
    ['generic', 'send'],
  ] as const)('primo messaggio: %s -> %s', (key, expected) => {
    expect(startErrorKey(new ApiError(key))).toBe(expected);
  });

  it('oggi e ieri si calcolano sul giorno di Roma', () => {
    const now = Date.parse('2026-12-10T23:30:00Z'); // a Roma è già l'11
    expect(dayKind('2026-12-11', now)).toBe('today');
    expect(dayKind('2026-12-10', now)).toBe('yesterday');
    expect(dayKind('2026-12-01', now)).toBe('date');
  });
});

describe('nuova conversazione', () => {
  it('vuole l’id di una casa', () => {
    expect(newConversationParams({})).toBeNull();
    expect(newConversationParams({ casa: '../x' })).toBeNull();
    expect(newConversationParams({ casa: 'abc_1-2' })).toEqual({ propertyId: 'abc_1-2' });
    expect(newConversationParams({ casa: ['abc', 'def'] })).toEqual({ propertyId: 'abc' });
  });

  it('accetta date e ospiti solo se sensati', () => {
    expect(newConversationParams({ casa: 'abc', checkIn: '2026-12-20', checkOut: '2026-12-23', guests: '2' })).toEqual({
      propertyId: 'abc',
      checkIn: '2026-12-20',
      checkOut: '2026-12-23',
      guests: 2,
    });
    expect(newConversationParams({ casa: 'abc', checkIn: '2026-12-23', checkOut: '2026-12-20', guests: '0' })).toEqual({
      propertyId: 'abc',
    });
    expect(newConversationParams({ casa: 'abc', checkIn: '2026-02-31', checkOut: '2026-03-05', guests: '2.5' })).toEqual({
      propertyId: 'abc',
    });
  });

  it('con la prenotazione manda quella, non le date', () => {
    const params = newConversationParams({ casa: 'abc', prenotazione: 'b1', checkIn: '2026-12-20', checkOut: '2026-12-23' })!;
    expect(startInput(params, 'Ciao', 'fr', 'Ada')).toEqual({
      propertyId: 'abc',
      bookingId: 'b1',
      text: 'Ciao',
      language: 'fr',
      guestName: 'Ada',
    });
  });

  it('senza prenotazione manda date e ospiti; senza nome non manda guestName', () => {
    const params = newConversationParams({ casa: 'abc', checkIn: '2026-12-20', checkOut: '2026-12-23', guests: '3' })!;
    expect(startInput(params, 'Ciao', 'it', null)).toEqual({
      propertyId: 'abc',
      checkIn: '2026-12-20',
      checkOut: '2026-12-23',
      guests: 3,
      text: 'Ciao',
      language: 'it',
    });
  });
});

describe('codice del Guest Hub', () => {
  it.each([
    ['not-found', 'profile.redeemInvalid'],
    ['rate-limited', 'app.core.errors.rate-limited'],
    ['network', 'app.core.errors.network'],
    ['generic', 'profile.redeemError'],
    ['email-not-verified', 'profile.redeemError'],
  ] as const)('errore %s -> %s', (key, expected) => {
    expect(redeemErrorKey(new ApiError(key))).toBe(expected);
  });
});
