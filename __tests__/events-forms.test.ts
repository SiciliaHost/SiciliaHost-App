import {
  EMPTY_PROPOSAL,
  maskDate,
  maskTime,
  parseDate,
  parseTime,
  proposalErrorKey,
  proposalServerField,
  toggleGenre,
  toProposalPayload,
  validateProposal,
  type ProposalDraft,
} from '@/features/events/forms/proposal';
import { supportErrorKey, supportServerField, toSupportPayload, validateSupport } from '@/features/events/forms/support';

// Le 00:30 del 2 dicembre a Roma: in UTC è ancora il primo.
const NOW = new Date('2026-12-01T23:30:00Z');

const good: ProposalDraft = {
  ...EMPTY_PROPOSAL,
  title: 'Concerto di prova',
  description: 'Una serata inventata per provare il modulo.',
  venueName: 'Sala Finta',
  address: 'Via di Prova 1',
  date: '20/12/2026',
  startTime: '21:00',
  genres: ['musica'],
  organizerName: 'Organizzatore Finto',
  email: 'prova@esempio.example',
  consent: true,
};

describe('maschere di data e ora', () => {
  it('mettono i separatori mentre si scrive, senza bloccare la cancellazione', () => {
    expect(maskDate('04122026')).toBe('04/12/2026');
    expect(maskDate('04')).toBe('04');
    expect(maskDate('041')).toBe('04/1');
    expect(maskDate('04/12/20261')).toBe('04/12/2026');
    expect(maskTime('2100')).toBe('21:00');
    expect(maskTime('21')).toBe('21');
    expect(maskTime('9')).toBe('09');
    expect(maskTime('093')).toBe('09:3');
    expect(maskTime('')).toBe('');
  });

  it('accettano solo giorni e ore veri', () => {
    expect(parseDate('04/12/2026')).toBe('2026-12-04');
    expect(parseDate('31/09/2026')).toBeNull();
    expect(parseDate('4/12/26')).toBeNull();
    expect(parseTime('23:59')).toBe('23:59');
    expect(parseTime('24:00')).toBeNull();
    expect(parseTime('9:00')).toBeNull();
  });
});

describe('convalida della proposta (come validateSubmission del server)', () => {
  it('una proposta completa non ha errori', () => {
    expect(validateProposal(good, NOW)).toEqual({});
  });

  it('un modulo vuoto segnala tutti i campi obbligatori', () => {
    expect(Object.keys(validateProposal(EMPTY_PROPOSAL, NOW)).sort()).toEqual(
      ['address', 'consent', 'date', 'description', 'email', 'genres', 'organizerName', 'startTime', 'title', 'venueName'].sort()
    );
  });

  it.each<[string, Partial<ProposalDraft>, Record<string, string>]>([
    ['titolo corto', { title: 'ab' }, { title: 'title' }],
    ['titolo lungo', { title: 'a'.repeat(121) }, { title: 'title' }],
    ['descrizione corta', { description: 'troppo corta' }, { description: 'description' }],
    ['email senza dominio', { email: 'prova@esempio' }, { email: 'email' }],
    ['quattro generi', { genres: ['musica', 'mercati', 'famiglia', 'food-vino'] }, { genres: 'genres' }],
    ['data passata', { date: '01/12/2026' }, { date: 'date_past' }],
    ['oggi ma ora passata', { date: '02/12/2026', startTime: '00:10' }, { date: 'date_past' }],
    ['troppo lontana', { date: '10/12/2027' }, { date: 'date_far' }],
    ['fine non valida', { endTime: '99:00' }, { endTime: 'endTime' }],
    ['link senza http', { ticketUrl: 'esempio.example' }, { ticketUrl: 'ticketUrl' }],
    ['prezzo lungo', { priceInfo: 'x'.repeat(81) }, { priceInfo: 'priceInfo' }],
  ])('%s', (_name, patch, errors) => {
    expect(validateProposal({ ...good, ...patch }, NOW)).toEqual(errors);
  });

  it('oggi più tardi va bene, e l’ora conta a Roma', () => {
    expect(validateProposal({ ...good, date: '02/12/2026', startTime: '00:45' }, NOW)).toEqual({});
  });

  it('al server va la data ISO, i testi ripuliti e il campo trappola vuoto', () => {
    expect(toProposalPayload({ ...good, title: '  Concerto di prova  ', endTime: '', ticketUrl: ' ' })).toEqual({
      title: 'Concerto di prova',
      description: good.description,
      venueName: 'Sala Finta',
      address: 'Via di Prova 1',
      date: '2026-12-20',
      startTime: '21:00',
      genres: ['musica'],
      organizerName: 'Organizzatore Finto',
      email: 'prova@esempio.example',
      website: '',
    });
  });

  it('i codici del server diventano testi del sito', () => {
    expect(proposalErrorKey('rate_limited')).toBe('submitEvent.errors.rate_limited');
    expect(proposalErrorKey('network')).toBe('app.core.errors.network');
    expect(proposalErrorKey('qualcosa_di_nuovo')).toBe('submitEvent.errors.generic');
    expect(proposalErrorKey('constructor')).toBe('submitEvent.errors.generic');
    expect(proposalServerField('date_far')).toBe('date');
    expect(proposalServerField('rate_limited')).toBeNull();
  });

  it('i generi si accendono e spengono, al massimo tre', () => {
    expect(toggleGenre(['musica'], 'musica')).toEqual([]);
    expect(toggleGenre(['musica', 'mercati', 'famiglia'], 'food-vino')).toEqual(['musica', 'mercati', 'famiglia']);
  });
});

describe('assistenza', () => {
  const draft = { name: 'Ospite Finto', email: 'ospite@esempio.example', message: 'Messaggio di prova abbastanza lungo.' };

  it('controlla nome, email e messaggio', () => {
    expect(validateSupport(draft)).toEqual({});
    expect(validateSupport({ name: ' ', email: 'x', message: 'corto' })).toEqual({ name: 'name', email: 'email', message: 'message' });
    expect(validateSupport({ ...draft, name: 'a'.repeat(81), message: 'a'.repeat(2001) })).toEqual({ name: 'name', message: 'message' });
  });

  it('manda la lingua e il campo trappola vuoto', () => {
    expect(toSupportPayload({ ...draft, name: ' Ospite Finto ' }, 'pl')).toEqual({ ...draft, language: 'pl', website: '' });
  });

  it('i codici del server non arrivano mai grezzi a schermo', () => {
    expect(supportErrorKey('rate_limited')).toBe('app.events.support.errors.rate_limited');
    expect(supportErrorKey('invalid_email')).toBe('app.events.support.errors.email');
    expect(supportErrorKey('network')).toBe('app.core.errors.network');
    expect(supportErrorKey('toString')).toBe('app.events.support.errors.generic');
    expect(supportServerField('invalid_message')).toBe('message');
    expect(supportServerField('send_failed')).toBeNull();
  });
});
