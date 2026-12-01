// Eventi, moduli e pagine informative montati davvero, con il backend finto.
import { fireEvent, render, screen, userEvent, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Alert, Linking } from 'react-native';

import { ApiError, getEventDetail, listEvents, sendSupportMessage, submitEventProposal } from '@/api';
import { useAuth } from '@/auth';
import { ProposeEventScreen } from '@/features/events/forms/ProposeEventScreen';
import { SupportScreen } from '@/features/events/forms/SupportScreen';
import { EventDetailScreen } from '@/features/events/detail/EventDetailScreen';
import { EventsScreen } from '@/features/events/list/EventsScreen';
import { BecomeHostScreen, ExperiencesScreen, LegalScreen } from '@/features/events/info/InfoScreens';
import { I18nProvider } from '@/i18n';

import { makeEvent, makeEventDetail } from './fixtures/events';

const mockPush = jest.fn();
const mockReplace = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, dismissTo: jest.fn(), back: jest.fn(), canGoBack: () => true }),
}));
jest.mock('@/auth', () => ({ useAuth: jest.fn() }));
jest.mock('@/api', () => {
  const errors = jest.requireActual('@/api/errors');
  return {
    ...errors,
    listEvents: jest.fn(),
    getEventDetail: jest.fn(),
    submitEventProposal: jest.fn(),
    sendSupportMessage: jest.fn(),
  };
});

// Scrivere un modulo intero, carattere per carattere, richiede più dei 5 secondi predefiniti.
jest.setTimeout(30_000);

const events = jest.mocked(listEvents);
const detail = jest.mocked(getEventDetail);
const propose = jest.mocked(submitEventProposal);
const support = jest.mocked(sendSupportMessage);
const auth = jest.mocked(useAuth);
const openURL = jest.spyOn(Linking, 'openURL');
jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);

const wrap = (ui: ReactNode, tag = 'it') => <I18nProvider deviceTags={[tag]}>{ui}</I18nProvider>;
const press = (name: string | RegExp) => userEvent.press(screen.getByRole('button', { name }));
const future = (days: number, hour = 21) => {
  const day = new Date(Date.now() + days * 86_400_000);
  day.setHours(hour, 0, 0, 0);
  return day.getTime();
};

beforeEach(() => {
  jest.clearAllMocks();
  openURL.mockResolvedValue(undefined);
  auth.mockReturnValue({ user: null, loading: false, emailVerified: false, signOut: jest.fn(), refreshUser: jest.fn() } as never);
});

describe('elenco eventi', () => {
  const list = [
    makeEvent({ id: 'musica', title: { it: 'Concerto sul mare' }, genres: ['musica'], startAt: future(3), endAt: future(3, 23) }),
    makeEvent({ id: 'mercato', title: { it: 'Mercatino di prova' }, genres: ['mercati'], startAt: future(5), endAt: future(5, 23) }),
    makeEvent({ id: 'vecchio', title: { it: 'Evento passato' }, startAt: future(-9), endAt: future(-9, 23) }),
  ];

  it('titolo, filtri e schede; gli eventi finiti non ci sono', async () => {
    events.mockResolvedValue(list);
    await render(wrap(<EventsScreen />));
    expect(await screen.findByText('Concerto sul mare')).toBeOnTheScreen();
    expect(screen.getByTestId('route:(tabs)/eventi')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Eventi a Palermo' })).toBeOnTheScreen();
    expect(screen.queryByText('Evento passato')).toBeNull();
    // Solo i generi che hanno eventi.
    expect(screen.getByRole('button', { name: 'Musica' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Teatro e spettacolo' })).toBeNull();
    // Una sola chiamata: i filtri lavorano sul telefono.
    expect(events).toHaveBeenCalledTimes(1);
  });

  it('il filtro per genere e quello «azzera»', async () => {
    events.mockResolvedValue(list);
    await render(wrap(<EventsScreen />));
    await screen.findByText('Concerto sul mare');
    await press('Mercati');
    expect(screen.queryByText('Concerto sul mare')).toBeNull();
    expect(screen.getByText('Mercatino di prova')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Mercati' })).toBeSelected();
    await press('Tutti');
    expect(screen.getByText('Concerto sul mare')).toBeOnTheScreen();
    expect(events).toHaveBeenCalledTimes(1);
  });

  it('la ricerca senza risultati offre di azzerare i filtri', async () => {
    events.mockResolvedValue(list);
    await render(wrap(<EventsScreen />));
    await screen.findByText('Concerto sul mare');
    await userEvent.type(screen.getByLabelText('Cerca eventi'), 'introvabile');
    expect(await screen.findByText('Nessun evento con questi filtri.')).toBeOnTheScreen();
    await press('Azzera filtri');
    expect(await screen.findByText('Concerto sul mare')).toBeOnTheScreen();
  });

  it('senza eventi invita a proporne uno', async () => {
    events.mockResolvedValue([]);
    await render(wrap(<EventsScreen />));
    await press('Proponilo qui');
    expect(mockPush).toHaveBeenCalledWith('/eventi/proponi');
  });

  it('una scheda porta al dettaglio', async () => {
    events.mockResolvedValue(list);
    await render(wrap(<EventsScreen />));
    await userEvent.press(await screen.findByRole('button', { name: /^Concerto sul mare/ }));
    expect(mockPush).toHaveBeenCalledWith('/eventi/musica');
  });

  it('errore con «riprova»; durante il caricamento il testID c’è', async () => {
    events.mockRejectedValueOnce(new ApiError('network')).mockResolvedValueOnce(list);
    await render(wrap(<EventsScreen />));
    expect(screen.getByTestId('route:(tabs)/eventi')).toBeOnTheScreen();
    expect(await screen.findByText('Connessione assente. Controlla la rete e riprova.')).toBeOnTheScreen();
    await press('Riprova');
    expect(await screen.findByText('Concerto sul mare')).toBeOnTheScreen();
  });
});

describe('dettaglio evento', () => {
  const full = makeEventDetail({
    id: 'concerto',
    title: { it: 'Concerto sul mare' },
    startAt: future(4),
    endAt: future(4, 23),
    coordinates: { lat: 38.1, lng: 13.3 },
    ticketUrl: 'https://biglietti.example/concerto',
    priceInfo: '10 €',
    posterCredit: { label: '@account_finto', url: 'https://social.example/post' },
    articleSources: [{ url: 'https://fonte.example/pagina', title: 'Fonte di prova' }, { url: 'javascript:1', title: 'No' }],
    article: {
      it: {
        summary: 'Una serata di prova.',
        body: ['Primo paragrafo.', 'Secondo paragrafo.'],
        performers: ['Artista Finto'],
        highlights: ['Tramonto sul mare'],
        faq: [{ q: 'Serve il biglietto?', a: 'Sì, di prova.' }],
      },
    },
  });

  beforeEach(() => {
    events.mockResolvedValue([full, makeEvent({ id: 'altro', title: { it: 'Altro evento' }, startAt: future(6), endAt: future(6, 23) })]);
  });

  it('mostra l’articolo, il luogo con la mappa esatta e gli altri eventi', async () => {
    detail.mockResolvedValue(full);
    await render(wrap(<EventDetailScreen id="concerto" />));
    expect(await screen.findByRole('header', { name: 'Concerto sul mare' })).toBeOnTheScreen();
    expect(screen.getByTestId('route:eventi/[id]')).toBeOnTheScreen();
    for (const text of ['Una serata di prova.', 'Primo paragrafo.', 'Artista Finto', 'Tramonto sul mare', '10 €']) {
      expect(screen.getByText(text)).toBeOnTheScreen();
    }
    expect(screen.getByTestId('webview')).toBeOnTheScreen();
    expect(await screen.findByText('Altro evento')).toBeOnTheScreen();
  });

  it('biglietti e calendario si aprono; i link strani no', async () => {
    detail.mockResolvedValue(full);
    await render(wrap(<EventDetailScreen id="concerto" />));
    await press('Biglietti e info');
    expect(openURL).toHaveBeenLastCalledWith('https://biglietti.example/concerto');
    await press('Apple, Outlook (.ics)');
    expect(openURL).toHaveBeenLastCalledWith('https://siciliahost.com/api/eventi/concerto/ics');
    await press('Google Calendar');
    expect(String(openURL.mock.calls.at(-1)?.[0])).toMatch(/^https:\/\/calendar\.google\.com\/calendar\/render\?/);
    expect(screen.getByText('Fonte di prova')).toBeOnTheScreen();
    expect(screen.queryByText('No')).toBeNull();
  });

  it('le domande frequenti si aprono e si chiudono', async () => {
    detail.mockResolvedValue(full);
    await render(wrap(<EventDetailScreen id="concerto" />));
    const question = await screen.findByRole('button', { name: 'Serve il biglietto?' });
    expect(screen.queryByText('Sì, di prova.')).toBeNull();
    await userEvent.press(question);
    expect(screen.getByText('Sì, di prova.')).toBeOnTheScreen();
    expect(question).toBeExpanded();
  });

  it('un evento finito lo dice e non offre biglietti né calendario', async () => {
    detail.mockResolvedValue({ ...full, startAt: future(-5), endAt: future(-5, 23) });
    await render(wrap(<EventDetailScreen id="concerto" />));
    expect(await screen.findByText('Questo evento si è concluso.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Biglietti e info' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Google Calendar' })).toBeNull();
  });

  it('un evento inesistente non è un errore', async () => {
    detail.mockResolvedValue(null);
    await render(wrap(<EventDetailScreen id="x" />));
    expect(await screen.findByText("Questo evento non c'è più.")).toBeOnTheScreen();
    expect(screen.getByTestId('route:eventi/[id]')).toBeOnTheScreen();
    expect(screen.queryByText('Qualcosa è andato storto')).toBeNull();
  });

  it('una copia rimanda all’originale', async () => {
    detail.mockImplementation(async (id) => (id === 'copia' ? makeEventDetail({ id: 'copia', duplicateOf: 'vero' }) : makeEventDetail({ id: 'vero' })));
    await render(wrap(<EventDetailScreen id="copia" />));
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/eventi/vero'));
    expect(screen.getByTestId('route:eventi/[id]')).toBeOnTheScreen();
  });

  it('senza articolo usa il testo di ripiego del sito', async () => {
    detail.mockResolvedValue(makeEventDetail({ id: 'e', startAt: future(4), endAt: future(4, 23) }));
    await render(wrap(<EventDetailScreen id="e" />));
    expect(await screen.findByText(/Prima di andare controlla orari e biglietti/)).toBeOnTheScreen();
  });

  it('dormire: porta alla ricerca con le date dell’evento', async () => {
    detail.mockResolvedValue(full);
    await render(wrap(<EventDetailScreen id="concerto" />));
    await userEvent.press(await screen.findByRole('button', { name: /^Case libere dal/ }));
    expect(mockPush).toHaveBeenCalledWith(expect.stringMatching(/^\/search\?checkIn=\d{4}-\d{2}-\d{2}&checkOut=\d{4}-\d{2}-\d{2}$/));
  });
});

describe('proponi un evento', () => {
  const fill = async (label: string, text: string) => userEvent.type(screen.getByLabelText(label), text);
  const futureDate = () => {
    const d = new Date(Date.now() + 40 * 86_400_000);
    return `${String(d.getDate()).padStart(2, '0')}${String(d.getMonth() + 1).padStart(2, '0')}${d.getFullYear()}`;
  };

  const fillAll = async () => {
    await fill('Titolo', 'Concerto di prova');
    await fill('Descrizione', 'Una serata inventata per provare il modulo.');
    await userEvent.press(screen.getByRole('checkbox', { name: 'Musica' }));
    await fill('Nome del locale o del luogo', 'Sala Finta');
    await fill('Indirizzo', 'Via di Prova 1');
    await fill('Data', futureDate());
    await fill('Inizio', '2100');
    await fill('Il tuo nome o quello dell\'organizzatore', 'Organizzatore Finto');
    await fill('Email di contatto', 'prova@esempio.example');
    // Lo Switch nativo si accende con il suo evento, non con un tocco.
    await fireEvent(screen.getByRole('switch'), 'valueChange', true);
  };

  it('data e ora si scrivono in cifre e il modulo le ordina', async () => {
    await render(wrap(<ProposeEventScreen />));
    await fill('Data', '05072027');
    await fill('Inizio', '2130');
    expect(screen.getByDisplayValue('05/07/2027')).toBeOnTheScreen();
    expect(screen.getByDisplayValue('21:30')).toBeOnTheScreen();
  });

  it('un modulo vuoto segnala i campi e non chiama il server', async () => {
    await render(wrap(<ProposeEventScreen />));
    await press('Invia evento');
    expect(await screen.findByText('Controlla il titolo.')).toBeOnTheScreen();
    expect(screen.getByText('Scegli da 1 a 3 categorie.')).toBeOnTheScreen();
    expect(screen.getByText('Controlla i campi segnalati.')).toBeOnTheScreen();
    expect(propose).not.toHaveBeenCalled();
    expect(screen.getByTestId('route:eventi/proponi')).toBeOnTheScreen();
  });

  it('si possono scegliere al massimo tre generi', async () => {
    await render(wrap(<ProposeEventScreen />));
    for (const genre of ['Musica', 'Mercati', 'Famiglia']) await userEvent.press(screen.getByRole('checkbox', { name: genre }));
    expect(screen.getByRole('checkbox', { name: 'Food e vino' })).toBeDisabled();
  });

  it('invia, con la data in formato del server e il campo trappola vuoto, e ringrazia', async () => {
    propose.mockResolvedValue({ ok: true, posterStored: true });
    await render(wrap(<ProposeEventScreen />));
    await fillAll();
    await press('Invia evento');
    expect(await screen.findByText('Grazie, evento ricevuto')).toBeOnTheScreen();
    const sent = propose.mock.calls[0][0];
    expect(sent).toMatchObject({ title: 'Concerto di prova', genres: ['musica'], startTime: '21:00', website: '' });
    expect(sent.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it.each([
    ['rate_limited', 'Troppi invii ravvicinati. Riprova più tardi.'],
    ['network', 'Connessione assente. Controlla la rete e riprova.'],
    ['codice_mai_visto', 'Non siamo riusciti a inviare l\'evento. Riprova tra poco.'],
  ])('errore del server «%s» diventa un testo tradotto', async (code, text) => {
    propose.mockResolvedValue({ ok: false, error: code });
    await render(wrap(<ProposeEventScreen />));
    await fillAll();
    await press('Invia evento');
    expect(await screen.findByText(text)).toBeOnTheScreen();
    expect(screen.queryByText(code)).toBeNull();
  });
});

describe('assistenza', () => {
  it('precompila nome ed email dall’account', async () => {
    auth.mockReturnValue({ user: { displayName: 'Persona Finta', email: 'finta@esempio.example' }, loading: false } as never);
    await render(wrap(<SupportScreen />));
    expect(screen.getByDisplayValue('Persona Finta')).toBeOnTheScreen();
    expect(screen.getByDisplayValue('finta@esempio.example')).toBeOnTheScreen();
    expect(screen.getByTestId('route:assistenza')).toBeOnTheScreen();
  });

  it('controlla i campi prima di inviare', async () => {
    await render(wrap(<SupportScreen />));
    await press('Invia messaggio');
    expect(await screen.findByText('Indica il tuo nome (al massimo 80 caratteri).')).toBeOnTheScreen();
    expect(screen.getByText('Il messaggio deve avere tra 10 e 2000 caratteri.')).toBeOnTheScreen();
    expect(support).not.toHaveBeenCalled();
  });

  it('invia nome, email, messaggio, lingua e campo trappola vuoto', async () => {
    support.mockResolvedValue({ ok: true });
    await render(wrap(<SupportScreen />, 'fr'));
    await userEvent.type(screen.getByLabelText('Nom'), ' Persona Finta ');
    await userEvent.type(screen.getByLabelText('E-mail'), 'finta@esempio.example');
    await userEvent.type(screen.getByLabelText('Comment pouvons-nous vous aider ?'), 'Un messaggio di prova abbastanza lungo.');
    await press('Envoyer le message');
    expect(await screen.findByText('Message envoyé')).toBeOnTheScreen();
    expect(support).toHaveBeenCalledWith({
      name: 'Persona Finta',
      email: 'finta@esempio.example',
      message: 'Un messaggio di prova abbastanza lungo.',
      language: 'fr',
      website: '',
    });
  });

  it('un errore del server resta un testo tradotto, con l’email diretta sotto', async () => {
    support.mockResolvedValue({ ok: false, error: 'rate_limited' });
    await render(wrap(<SupportScreen />));
    await userEvent.type(screen.getByLabelText('Nome'), 'Persona Finta');
    await userEvent.type(screen.getByLabelText('Email'), 'finta@esempio.example');
    await userEvent.type(screen.getByLabelText('Come possiamo aiutarti?'), 'Un messaggio di prova abbastanza lungo.');
    await press('Invia messaggio');
    expect(await screen.findByText('Troppi invii ravvicinati. Riprova più tardi.')).toBeOnTheScreen();
    expect(screen.queryByText('rate_limited')).toBeNull();
    expect(screen.getByText('In alternativa scrivi a info@siciliahost.com.')).toBeOnTheScreen();
  });
});

describe('pagine informative', () => {
  it.each([
    ['privacy', 'route:privacy', 'Informativa sulla privacy', 'Titolare del trattamento'],
    ['terms', 'route:termini', 'Condizioni', null],
    ['cookie', 'route:cookie', 'cookie', null],
  ] as const)('%s mostra il testo legale del sito', async (kind, testID, titlePart, heading) => {
    await render(wrap(<LegalScreen testID={testID} kind={kind} />));
    expect(screen.getByTestId(testID)).toBeOnTheScreen();
    expect(screen.getAllByRole('header').some((node) => new RegExp(titlePart, 'i').test(String(node.props.children ?? '')))).toBe(true);
    if (heading) expect(screen.getByText(heading)).toBeOnTheScreen();
  });

  it('esperienze: l’annuncio del sito', async () => {
    await render(wrap(<ExperiencesScreen />));
    expect(screen.getByTestId('route:esperienze')).toBeOnTheScreen();
    expect(screen.getAllByRole('header', { name: /Esperienze/ }).length).toBeGreaterThan(0);
  });

  it('diventa host: informazioni, nessun negozio, un link al sito', async () => {
    await render(wrap(<BecomeHostScreen />, 'en'));
    expect(screen.getByTestId('route:diventa-host')).toBeOnTheScreen();
    expect(screen.queryByText(/Google Play|App Store/)).toBeNull();
    await press('Open the page on the website');
    expect(openURL).toHaveBeenCalledWith('https://siciliahost.com/en/diventa-host');
  });
});
