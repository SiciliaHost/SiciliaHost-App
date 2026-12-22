import { act, render, screen, userEvent, waitFor, within } from '@testing-library/react-native';
import type { ReactElement } from 'react';

import { ApiError } from '@/api/errors';
import { ChatView } from '@/features/account/components/ChatView';
import { MessagesView } from '@/features/account/components/MessagesView';
import { NewConversationView } from '@/features/account/components/NewConversationView';
import { ProfileView } from '@/features/account/components/ProfileView';
import { StaysView } from '@/features/account/components/StaysView';
import { I18nProvider } from '@/i18n';
import type { ConversationView } from '@/site/messaging';

// --- finti ----------------------------------------------------------------------------------
const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockNavigate = jest.fn();
let mockParams: Record<string, string> = {};
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, navigate: mockNavigate, back: jest.fn(), canGoBack: () => true }),
  useNavigation: () => ({ setOptions: jest.fn() }),
  useLocalSearchParams: () => mockParams,
  useFocusEffect: (effect: () => void | (() => void)) => require('react').useEffect(effect, [effect]),
}));

const mockAuth = {
  user: null as null | Record<string, unknown>,
  loading: false,
  emailVerified: false,
  signOut: jest.fn(async () => {
    mockAuth.user = null;
  }),
  refreshUser: jest.fn(async () => null),
};
jest.mock('@/auth', () => ({ useAuth: () => mockAuth }));

const mockApi = {
  listMyBookings: jest.fn(),
  redeemGuestHubCode: jest.fn(),
  listConversations: jest.fn(),
  getConversation: jest.fn(),
  sendChatMessage: jest.fn(),
  startConversation: jest.fn(),
  getMessagingStatus: jest.fn(),
  getPropertyDetail: jest.fn(),
  updateMyProfile: jest.fn(),
  deleteMyAccount: jest.fn(),
};
jest.mock('@/api', () => ({
  ...jest.requireActual('@/api/errors'),
  listMyBookings: (...a: unknown[]) => mockApi.listMyBookings(...a),
  redeemGuestHubCode: (...a: unknown[]) => mockApi.redeemGuestHubCode(...a),
  listConversations: (...a: unknown[]) => mockApi.listConversations(...a),
  getConversation: (...a: unknown[]) => mockApi.getConversation(...a),
  sendChatMessage: (...a: unknown[]) => mockApi.sendChatMessage(...a),
  startConversation: (...a: unknown[]) => mockApi.startConversation(...a),
  getMessagingStatus: (...a: unknown[]) => mockApi.getMessagingStatus(...a),
  getPropertyDetail: (...a: unknown[]) => mockApi.getPropertyDetail(...a),
  updateMyProfile: (...a: unknown[]) => mockApi.updateMyProfile(...a),
  deleteMyAccount: (...a: unknown[]) => mockApi.deleteMyAccount(...a),
}));
const mockFirebaseAuth = { languageCode: null as string | null, currentUser: { getIdToken: jest.fn(async () => 't') } };
jest.mock('@/api/firebase', () => ({ accountAuth: () => mockFirebaseAuth }));

const mockReauth = jest.fn(async () => undefined);
jest.mock('firebase/auth', () => ({
  reauthenticateWithCredential: (...a: unknown[]) => (mockReauth as (...args: unknown[]) => Promise<void>)(...a),
  EmailAuthProvider: { credential: (email: string, password: string) => ({ email, password }) },
  sendEmailVerification: jest.fn(),
}));
jest.mock('@/features/account/dates', () => ({ ...jest.requireActual('@/features/account/dates'), romeToday: () => '2026-12-10' }));

// --- dati inventati ---------------------------------------------------------------------------
const verifiedUser = () => ({
  uid: 'u1',
  email: 'prova@example.com',
  displayName: 'Ada Prova',
  providerData: [{ providerId: 'password' }],
  getIdToken: jest.fn(async () => 'fresco'),
});
const signIn = (verified = true) => {
  mockAuth.user = verifiedUser();
  mockAuth.emailVerified = verified;
};

const booking = (id: string, over: Record<string, unknown> = {}) => ({
  id,
  propertyId: `casa-${id}`,
  property: { title: { it: `Casa ${id}` }, zone: 'Kalsa' },
  checkIn: '2026-12-20',
  checkOut: '2026-12-23',
  status: 'confirmed',
  guestHubCode: 'CODICE',
  ...over,
});

const conversation = (over: Partial<ConversationView> = {}): ConversationView => ({
  id: 'c1',
  propertyId: 'casa-b1',
  propertyTitle: { it: 'Casa Azzurra' },
  coverPhoto: null,
  guestName: 'Ada',
  guestEmail: null,
  request: { checkIn: '2026-12-20', checkOut: '2026-12-23', guests: 2 },
  booking: null,
  hostContact: null,
  lastMessage: { text: 'Benvenuta!', from: 'host', at: Date.parse('2026-12-09T10:00:00Z') },
  unread: true,
  updatedAt: 1,
  ...over,
});

const renderIt = (ui: ReactElement) => render(<I18nProvider deviceTags={['it']}>{ui}</I18nProvider>);

beforeEach(async () => {
  jest.clearAllMocks();
  mockParams = {};
  mockAuth.user = null;
  mockAuth.loading = false;
  mockAuth.emailVerified = false;
  mockFirebaseAuth.languageCode = null;
  await require('@react-native-async-storage/async-storage').clear();
  mockApi.getMessagingStatus.mockResolvedValue({ host: { enabled: false, unread: 0 }, guest: { enabled: true, unread: 0 } });
});

// --- soggiorni --------------------------------------------------------------------------------
describe('Soggiorni', () => {
  it('da disconnessi invita ad accedere, senza chiamare il backend', async () => {
    await renderIt(<StaysView testID="route:stays" />);
    expect(screen.getByTestId('route:stays')).toBeOnTheScreen();
    expect(screen.getByText('I miei soggiorni')).toBeOnTheScreen();
    await userEvent.press(screen.getByRole('button', { name: 'Accedi' }));
    expect(mockPush).toHaveBeenCalledWith('/accedi');
    expect(mockApi.listMyBookings).not.toHaveBeenCalled();
  });

  it('con l’email da verificare mostra l’avviso e non chiama il backend', async () => {
    signIn(false);
    await renderIt(<StaysView testID="route:stays" />);
    expect(screen.getByText('Verifica la tua email')).toBeOnTheScreen();
    await userEvent.press(screen.getByRole('button', { name: 'Ho verificato' }));
    expect(mockAuth.refreshUser).toHaveBeenCalled();
    expect(await screen.findByText(/Non risulta ancora verificata/)).toBeOnTheScreen();
    expect(mockApi.listMyBookings).not.toHaveBeenCalled();
  });

  it("mostra i soggiorni: il Guest Hub solo dove è aperto, «Scrivi all'host» tranne che per le annullate", async () => {
    signIn();
    mockApi.listMyBookings.mockResolvedValue([
      booking('b1'),
      booking('b2', { status: 'awaiting_confirmation', guestHubCode: undefined }),
      booking('b3', { status: 'cancelled', guestHubCode: undefined, checkIn: '2026-11-01', checkOut: '2026-11-03' }),
    ]);
    await renderIt(<StaysView testID="route:stays" />);
    expect(await screen.findByText('Casa b1')).toBeOnTheScreen();
    await userEvent.press(screen.getByRole('button', { name: /Apri il Guest Hub di Casa b1/ }));
    expect(mockPush).toHaveBeenCalledWith('/hub/b1');
    expect(screen.queryByRole('button', { name: /Apri il Guest Hub di Casa b2/ })).toBeNull();
    expect(screen.getByText('Passati e annullati')).toBeOnTheScreen();
    expect(within(screen.getByTestId('stay:b3')).queryByRole('button', { name: "Scrivi all'host" })).toBeNull();
    expect(within(screen.getByTestId('stay:b2')).getByRole('button', { name: "Scrivi all'host" })).toBeOnTheScreen();
    await userEvent.press(within(screen.getByTestId('stay:b2')).getByRole('button', { name: "Scrivi all'host" }));
    expect(mockPush).toHaveBeenLastCalledWith('/messaggi/nuovo?casa=casa-b2&prenotazione=b2');
  });

  it('un errore mostra «Riprova» e ricarica', async () => {
    signIn();
    mockApi.listMyBookings.mockRejectedValueOnce(new ApiError('network')).mockResolvedValue([booking('b1')]);
    await renderIt(<StaysView testID="route:stays" />);
    expect(await screen.findByText(/Connessione assente/)).toBeOnTheScreen();
    await userEvent.press(screen.getByRole('button', { name: 'Riprova' }));
    expect(await screen.findByText('Casa b1')).toBeOnTheScreen();
  });

  it('senza soggiorni propone di cercare una casa', async () => {
    signIn();
    mockApi.listMyBookings.mockResolvedValue([]);
    await renderIt(<StaysView testID="route:stays" />);
    await userEvent.press(await screen.findByRole('button', { name: 'Cerca una casa' }));
    expect(mockNavigate).toHaveBeenCalledWith('/soggiorni');
  });

  it('aggiunge un soggiorno con il codice e ricarica l’elenco', async () => {
    signIn();
    mockApi.listMyBookings.mockResolvedValueOnce([]).mockResolvedValue([booking('b9')]);
    mockApi.redeemGuestHubCode.mockResolvedValue(booking('b9'));
    await renderIt(<StaysView testID="route:stays" />);
    await userEvent.press(await screen.findByRole('button', { name: 'Aggiungi con codice' }));
    await userEvent.type(screen.getByLabelText('Codice del soggiorno'), '  ABC123 ');
    await userEvent.press(screen.getByRole('button', { name: 'Sblocca' }));
    await waitFor(() => expect(mockApi.redeemGuestHubCode).toHaveBeenCalledWith('ABC123'));
    expect(await screen.findByText('Casa b9')).toBeOnTheScreen();
  });

  it('un codice sbagliato dice che non è valido', async () => {
    signIn();
    mockApi.listMyBookings.mockResolvedValue([]);
    mockApi.redeemGuestHubCode.mockRejectedValue(new ApiError('not-found'));
    await renderIt(<StaysView testID="route:stays" />);
    await userEvent.press(await screen.findByRole('button', { name: 'Aggiungi con codice' }));
    await userEvent.type(screen.getByLabelText('Codice del soggiorno'), 'NO');
    await userEvent.press(screen.getByRole('button', { name: 'Sblocca' }));
    expect(await screen.findByText(/Codice non valido/)).toBeOnTheScreen();
  });
});

// --- profilo ----------------------------------------------------------------------------------
describe('Profilo', () => {
  it('da disconnessi: invito in cima e solo le categorie che non servono l’account', async () => {
    await renderIt(<ProfileView testID="route:profile" />);
    expect(screen.getByTestId('route:profile')).toBeOnTheScreen();
    expect(screen.getByText('Accedi per ritrovare soggiorni e messaggi.')).toBeOnTheScreen();
    expect(screen.getByTestId('hub-tile:language')).toBeOnTheScreen();
    expect(screen.getByTestId('hub-tile:info')).toBeOnTheScreen();
    expect(screen.getByTestId('hub-tile:host')).toBeOnTheScreen();
    expect(screen.queryByTestId('hub-tile:account')).toBeNull();
    expect(screen.queryByTestId('hub-tile:messages')).toBeNull();
    expect(screen.queryByTestId('hub-tile:stays')).toBeNull();
  });

  it('connessi: «I miei soggiorni» è il primo riquadro e apre la sua rotta', async () => {
    signIn();
    await renderIt(<ProfileView testID="route:profile" />);
    const tile = screen.getByTestId('hub-tile:stays');
    expect(tile.props.accessibilityLabel).toBe('I miei soggiorni. Prenotazioni e Guest Hub');
    await userEvent.press(tile);
    expect(mockPush).toHaveBeenCalledWith('/miei-soggiorni');
  });

  it('connessi: nome ed email in cima e Messaggi con le non lette', async () => {
    signIn();
    mockApi.getMessagingStatus.mockResolvedValue({ host: { enabled: false, unread: 0 }, guest: { enabled: true, unread: 2 } });
    await renderIt(<ProfileView testID="route:profile" />);
    expect(screen.getByText('Ada Prova')).toBeOnTheScreen();
    expect(await screen.findByText('2 conversazioni da leggere')).toBeOnTheScreen();
    expect(screen.getAllByText('prova@example.com').length).toBeGreaterThan(0);
  });

  it('Diventa host apre la rotta dell’area D', async () => {
    await renderIt(<ProfileView testID="route:profile" />);
    await userEvent.press(screen.getByTestId('hub-tile:host'));
    expect(mockPush).toHaveBeenCalledWith('/diventa-host');
  });

  it('Assistenza e legali portano alle rotte dell’area D', async () => {
    await renderIt(<ProfileView testID="route:profile" />);
    await userEvent.press(screen.getByTestId('hub-tile:info'));
    for (const [name, path] of [['Assistenza', '/assistenza'], ['Privacy', '/privacy'], ['Termini', '/termini'], ['Cookie', '/cookie']] as const) {
      await userEvent.press(screen.getByRole('button', { name }));
      expect(mockPush).toHaveBeenLastCalledWith(path);
    }
  });

  it('cambia lingua: vale subito, le email di Firebase la seguono e, connessi, si salva sull’account', async () => {
    signIn();
    mockApi.updateMyProfile.mockResolvedValue(undefined);
    await renderIt(<ProfileView testID="route:profile" />);
    await userEvent.press(screen.getByTestId('hub-tile:language'));
    await userEvent.press(screen.getByRole('radio', { name: 'English' }));
    await waitFor(() => expect(mockApi.updateMyProfile).toHaveBeenCalledWith('en'));
    expect(mockFirebaseAuth.languageCode).toBe('en');
    expect(await screen.findByText('Language')).toBeOnTheScreen();
  });

  it('esce dall’account', async () => {
    signIn();
    await renderIt(<ProfileView testID="route:profile" />);
    await userEvent.press(screen.getByTestId('hub-tile:account'));
    await userEvent.press(screen.getByRole('button', { name: 'Esci' }));
    expect(mockAuth.signOut).toHaveBeenCalled();
  });

  async function openDelete() {
    signIn();
    await renderIt(<ProfileView testID="route:profile" />);
    await userEvent.press(screen.getByTestId('hub-tile:account'));
    await userEvent.press(screen.getByRole('button', { name: 'Elimina il mio account' }));
  }

  it('l’eliminazione chiede una conferma esplicita e la password: senza, non parte niente', async () => {
    await openDelete();
    expect(screen.getByRole('button', { name: 'Elimina definitivamente' })).toBeOnTheScreen();
    expect(mockApi.deleteMyAccount).not.toHaveBeenCalled();
    await userEvent.press(screen.getByRole('button', { name: 'Elimina definitivamente' }));
    expect(await screen.findByText('Scrivi la tua password per confermare.')).toBeOnTheScreen();
    expect(mockApi.deleteMyAccount).not.toHaveBeenCalled();
    await userEvent.press(screen.getByRole('button', { name: 'Annulla' }));
    expect(screen.queryByRole('button', { name: 'Elimina definitivamente' })).toBeNull();
  });

  it('con la password elimina l’account e poi esce', async () => {
    await openDelete();
    mockApi.deleteMyAccount.mockResolvedValue(undefined);
    await userEvent.type(screen.getByLabelText('Conferma con la tua password'), 'segreta123');
    await userEvent.press(screen.getByRole('button', { name: 'Elimina definitivamente' }));
    await waitFor(() => expect(mockApi.deleteMyAccount).toHaveBeenCalled());
    expect(mockReauth).toHaveBeenCalled();
    expect(mockAuth.signOut).toHaveBeenCalled();
    expect(await screen.findByText('Il tuo account è stato eliminato.')).toBeOnTheScreen();
  });

  it('se si gestiscono ancora delle case rimanda all’app host e non esce', async () => {
    await openDelete();
    mockApi.deleteMyAccount.mockRejectedValue(new ApiError('owns-properties'));
    await userEvent.type(screen.getByLabelText('Conferma con la tua password'), 'segreta123');
    await userEvent.press(screen.getByRole('button', { name: 'Elimina definitivamente' }));
    expect(await screen.findByText(/app host/)).toBeOnTheScreen();
    expect(mockAuth.signOut).not.toHaveBeenCalled();
  });

  it('una password sbagliata non elimina niente', async () => {
    await openDelete();
    mockReauth.mockRejectedValueOnce(Object.assign(new Error('x'), { code: 'auth/wrong-password' }));
    await userEvent.type(screen.getByLabelText('Conferma con la tua password'), 'sbagliata');
    await userEvent.press(screen.getByRole('button', { name: 'Elimina definitivamente' }));
    expect(await screen.findByText('Email o password non corrette.')).toBeOnTheScreen();
    expect(mockApi.deleteMyAccount).not.toHaveBeenCalled();
  });
});

// --- messaggi ---------------------------------------------------------------------------------
describe('Messaggi', () => {
  it('l’elenco da disconnessi invita ad accedere', async () => {
    await renderIt(<MessagesView testID="route:messaggi" />);
    expect(screen.getByTestId('route:messaggi')).toBeOnTheScreen();
    expect(screen.getByText('Scrivi con gli host')).toBeOnTheScreen();
    expect(mockApi.listConversations).not.toHaveBeenCalled();
  });

  it('l’elenco mostra le conversazioni, le non lette, e apre la chat', async () => {
    signIn();
    mockApi.listConversations.mockResolvedValue([conversation(), conversation({ id: 'c2', propertyTitle: { it: 'Casa Verde' }, unread: false })]);
    await renderIt(<MessagesView testID="route:messaggi" />);
    expect(await screen.findByText('Casa Azzurra')).toBeOnTheScreen();
    await userEvent.press(screen.getByRole('button', { name: /Da leggere.*Casa Azzurra/ }));
    expect(mockPush).toHaveBeenCalledWith('/messaggi/c1');
  });

  it('senza conversazioni spiega come iniziare', async () => {
    signIn();
    mockApi.listConversations.mockResolvedValue([]);
    await renderIt(<MessagesView testID="route:messaggi" />);
    expect(await screen.findByText(/usa «Scrivi all'host»/)).toBeOnTheScreen();
  });

  it('un errore dell’elenco ha «Riprova»', async () => {
    signIn();
    mockApi.listConversations.mockRejectedValueOnce(new ApiError('unavailable')).mockResolvedValue([conversation()]);
    await renderIt(<MessagesView testID="route:messaggi" />);
    await userEvent.press(await screen.findByRole('button', { name: 'Riprova' }));
    expect(await screen.findByText('Casa Azzurra')).toBeOnTheScreen();
  });

  it('la chat si carica, mostra i messaggi e invia in modo ottimista', async () => {
    signIn();
    mockApi.getConversation.mockResolvedValue({
      conversation: conversation(),
      messages: [{ id: 'm1', from: 'host', text: 'Benvenuta!', at: Date.parse('2026-12-09T10:00:00Z'), context: null }],
    });
    let confirm: (message: unknown) => void = () => undefined;
    mockApi.sendChatMessage.mockReturnValue(new Promise((resolve) => (confirm = resolve)));
    await renderIt(<ChatView testID="route:chat" conversationId="c1" />);
    expect(screen.getByTestId('route:chat')).toBeOnTheScreen();
    expect(await screen.findByText('Benvenuta!')).toBeOnTheScreen();

    await userEvent.type(screen.getByLabelText('Il tuo messaggio'), 'Arriviamo alle 15');
    await userEvent.press(screen.getByRole('button', { name: 'Invia' }));
    // Subito in chat, in invio, e il campo è libero.
    expect(await screen.findByText('Arriviamo alle 15')).toBeOnTheScreen();
    expect(screen.getByText(/Invio…/)).toBeOnTheScreen();
    expect(screen.getByLabelText('Il tuo messaggio').props.value).toBe('');
    await act(async () => confirm({ id: 'm2', from: 'guest', text: 'Arriviamo alle 15', at: Date.now(), context: null }));
    await waitFor(() => expect(screen.queryByText(/Invio…/)).toBeNull());
    expect(screen.getByText('Arriviamo alle 15')).toBeOnTheScreen();
  });

  it('un invio rifiutato rimette il testo nel campo e dice perché', async () => {
    signIn();
    mockApi.getConversation.mockResolvedValue({ conversation: conversation(), messages: [] });
    mockApi.sendChatMessage.mockRejectedValue(new ApiError('rate-limited'));
    await renderIt(<ChatView testID="route:chat" conversationId="c1" />);
    await userEvent.type(await screen.findByLabelText('Il tuo messaggio'), 'Ciao');
    await userEvent.press(screen.getByRole('button', { name: 'Invia' }));
    expect(await screen.findByText(/troppi messaggi/)).toBeOnTheScreen();
    expect(screen.getByLabelText('Il tuo messaggio').props.value).toBe('Ciao');
  });

  it('i recapiti dell’host si aprono dalla scheda del soggiorno', async () => {
    signIn();
    mockApi.getConversation.mockResolvedValue({
      conversation: conversation({
        booking: { id: 'b1', status: 'confirmed', checkIn: '2026-12-20', checkOut: '2026-12-23', guests: 2, totalPrice: 300, depositAmount: 90 },
        hostContact: { name: 'Marta', phone: '+39 333 000 0000', phoneUrl: 'tel:+393330000000', whatsapp: null, whatsappUrl: null },
      }),
      messages: [],
    });
    await renderIt(<ChatView testID="route:chat" conversationId="c1" />);
    await userEvent.press(await screen.findByRole('button', { name: /Dettagli e recapiti/ }));
    expect(screen.getByRole('button', { name: /Chiama/ })).toBeOnTheScreen();
    expect(screen.getByText(/Recapiti di Marta/)).toBeOnTheScreen();
  });

  it('la chat da disconnessi non chiama il backend e tiene il suo testID', async () => {
    await renderIt(<ChatView testID="route:chat" conversationId="c1" />);
    expect(screen.getByTestId('route:chat')).toBeOnTheScreen();
    expect(mockApi.getConversation).not.toHaveBeenCalled();
  });
});

describe('Nuova conversazione', () => {
  beforeEach(() => {
    mockApi.getPropertyDetail.mockResolvedValue({ id: 'casa-1', title: { it: 'Casa Azzurra' }, zone: 'Kalsa', photos: [] });
  });

  it('senza `casa` chiede di sceglierne una', async () => {
    signIn();
    await renderIt(<NewConversationView testID="route:nuovo" />);
    expect(screen.getByTestId('route:nuovo')).toBeOnTheScreen();
    expect(screen.getByText('Scegli prima una casa')).toBeOnTheScreen();
  });

  it('scrive all’host con date e ospiti della scheda casa e apre la chat', async () => {
    signIn();
    mockParams = { casa: 'casa-1', checkIn: '2026-12-20', checkOut: '2026-12-23', guests: '2' };
    mockApi.startConversation.mockResolvedValue('c7');
    await renderIt(<NewConversationView testID="route:nuovo" />);
    expect(await screen.findByText('Casa Azzurra')).toBeOnTheScreen();
    await userEvent.type(screen.getByLabelText('Il tuo messaggio'), 'Ciao! Il parcheggio?');
    await userEvent.press(screen.getByRole('button', { name: 'Invia' }));
    await waitFor(() =>
      expect(mockApi.startConversation).toHaveBeenCalledWith({
        propertyId: 'casa-1',
        checkIn: '2026-12-20',
        checkOut: '2026-12-23',
        guests: 2,
        text: 'Ciao! Il parcheggio?',
        language: 'it',
        guestName: 'Ada Prova',
      })
    );
    expect(mockReplace).toHaveBeenCalledWith('/messaggi/c7');
  });

  it('una casa che non si può contattare lo dice', async () => {
    signIn();
    mockParams = { casa: 'casa-1' };
    mockApi.startConversation.mockRejectedValue(new ApiError('own-property'));
    await renderIt(<NewConversationView testID="route:nuovo" />);
    await userEvent.type(await screen.findByLabelText('Il tuo messaggio'), 'Ciao');
    await userEvent.press(screen.getByRole('button', { name: 'Invia' }));
    expect(await screen.findByText('Questa casa la gestisci tu.')).toBeOnTheScreen();
    expect(mockReplace).not.toHaveBeenCalled();
  });
});
