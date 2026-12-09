// Area A: le quattro schermate vere dentro il router, con un backend finto che risponde per
// percorso (dati inventati). Si controllano gli stati, i contratti con le altre aree e le regole
// di privacy della scheda.
import { userEvent } from '@testing-library/react-native';
import { renderRouter, screen, waitFor } from 'expo-router/testing-library';

import { addDays } from '@/site/availability';
import { todayInRome } from '@/site/stay';

import { makeProperty } from './explore-fixtures';

jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), useFonts: () => [true, null] }));

const mockBackend = jest.fn<Promise<unknown>, [string]>();
jest.mock('@/api/http', () => ({
  ...jest.requireActual('@/api/http'),
  request: () => new Promise(() => undefined),
  getJson: (path: string) => mockBackend(path),
  getJsonOrNull: (path: string) => mockBackend(path),
}));
jest.mock('firebase/functions', () => ({ getFunctions: () => ({}), httpsCallable: () => () => new Promise(() => undefined) }));
jest.mock('@/api/firebase', () => {
  const auth = () => ({ currentUser: null, authStateReady: async () => undefined, _getPersistenceType: () => 'LOCAL' });
  return {
    DEFAULT_APP_NAME: '[DEFAULT]',
    GUEST_HUB_APP_NAME: 'guest-hub',
    firebaseApp: () => ({}),
    functionsClient: () => ({}),
    accountAuth: auth,
    guestHubAuth: auth,
  };
});
jest.mock('firebase/auth', () => ({
  onAuthStateChanged: (_auth: unknown, next: (user: null) => void) => {
    next(null);
    return () => undefined;
  },
  signOut: async () => undefined,
  signInWithCustomToken: () => new Promise(() => undefined),
}));

jest.setTimeout(30_000);

const today = todayInRome();
const checkIn = addDays(today, 10);
const checkOut = addDays(today, 14);

const kalsa = makeProperty({ id: 'kalsa', title: { it: 'Casa alla Kalsa', en: 'Kalsa house' }, zone: 'Palermo — Kalsa', basePricePerNight: 90, maxGuests: 4, bedrooms: 2 });
const mondello = makeProperty({
  id: 'mondello',
  title: { it: 'Villa a Mondello', en: 'Mondello villa' },
  zone: 'Mondello',
  basePricePerNight: 150,
  bedrooms: 3,
  // Un punto esatto che non deve mai arrivare in una mappa pubblica.
  coordinates: { lat: 38.19999, lng: 13.33333 },
  publicArea: { lat: 38.2, lng: 13.3 },
});
const exactOnly = makeProperty({ id: 'solo-esatta', title: { it: 'Casa senza area', en: 'No-area house' }, zone: 'Cefalù', publicArea: undefined, coordinates: { lat: 38.0, lng: 14.0 } });

let blocked: { start: string; end: string }[] = [];
let houses = [kalsa, mondello];
let failing = false;

beforeEach(() => {
  blocked = [];
  houses = [kalsa, mondello];
  failing = false;
  mockBackend.mockReset();
  mockBackend.mockImplementation(async (path) => {
    if (failing) throw new TypeError('Network request failed');
    const [route, query = ''] = path.split('?');
    const params = new URLSearchParams(query);
    if (route === '/searchProperties') return houses.filter((house) => !params.get('zone') || house.zone === params.get('zone'));
    const id = decodeURIComponent(route.split('/').pop() ?? '');
    if (route.startsWith('/getPropertyDetail/')) return houses.find((house) => house.id === id) ?? null;
    if (route.startsWith('/getPropertyAvailability/')) return { blocked };
    throw new Error(`percorso non previsto: ${path}`);
  });
});

const render = (url: string) => renderRouter('./src/app', { initialUrl: url });
const press = (name: string | RegExp) => userEvent.press(screen.getByRole('button', { name }));

describe('Home', () => {
  it('mostra le case con il prezzo da «a notte», senza testi da sito né righe di dettaglio', async () => {
    await render('/');
    expect(await screen.findByTestId('property-card:kalsa')).toBeOnTheScreen();
    expect(screen.getByTestId('property-card:mondello')).toBeOnTheScreen();
    expect(screen.getByTestId('route:(tabs)/index')).toBeOnTheScreen();
    // Titolo, «N case», «Case per zona» e «Perché prenotare qui» non sono più nella home.
    expect(screen.queryByText('Holiday homes and apartments in Palermo and beyond')).toBeNull();
    // Le sole intestazioni sono quelle degli slider (eventi, Esplora Palermo): niente titolo di pagina.
    expect(screen.queryByRole('header', { name: /Holiday homes/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Kalsa, 1 home available/ })).toBeNull();
    expect(screen.queryByText(/Why book/i)).toBeNull();
  });

  it('una casa apre la sua scheda', async () => {
    await render('/');
    await userEvent.press(await screen.findByTestId('property-card:kalsa'));
    await waitFor(() => expect(screen).toHavePathname('/casa/kalsa'));
  });

  it('un link del sito con una ricerca passa ai risultati e lascia la home pulita', async () => {
    await render('/?zone=Mondello&guests=2');
    await waitFor(() => expect(screen).toHavePathname('/search'));
    expect(screen).toHaveSearchParams({ zone: 'Mondello', guests: '2' });
  });

  it('senza rete mostra un errore tradotto con «Riprova»', async () => {
    failing = true;
    await render('/');
    expect(await screen.findByText('No connection. Check your network and try again.')).toBeOnTheScreen();
    expect(screen.queryByText(/Network request failed/)).toBeNull();
    failing = false;
    await press('Try again');
    expect(await screen.findByTestId('property-card:kalsa')).toBeOnTheScreen();
  });

  it('la ricerca a pillola porta ai risultati con zona e ospiti scelti', async () => {
    await render('/');
    await userEvent.press(await screen.findByTestId('search-pill'));
    await userEvent.press(await screen.findByRole('button', { name: 'Mondello' }));
    await userEvent.press(screen.getByTestId('guests-more'));
    await userEvent.press(screen.getByTestId('guests-more'));
    // «Search» è anche il pulsante del megamenù: quello del foglio è l'ultimo disegnato.
    await userEvent.press(screen.getAllByRole('button', { name: 'Search' }).at(-1)!);
    await waitFor(() => expect(screen).toHavePathname('/search'));
    expect(screen).toHaveSearchParams({ zone: 'Mondello', guests: '2' });
  });
});

describe('Ricerca', () => {
  it('chiede al server zona e ospiti e porta le date alla scheda', async () => {
    await render(`/search?zone=Mondello&checkIn=${checkIn}&checkOut=${checkOut}&guests=2`);
    await userEvent.press(await screen.findByTestId('property-card:mondello'));
    await waitFor(() => expect(screen).toHavePathname('/casa/mondello'));
    expect(screen).toHaveSearchParams({ id: 'mondello', checkIn, checkOut, guests: '2' });
    expect(mockBackend).toHaveBeenCalledWith(expect.stringContaining('/searchProperties?zone=Mondello'));
  });

  it('ignora le date passate o storte', async () => {
    await render('/search?checkIn=2020-01-01&checkOut=2020-01-05');
    expect(await screen.findByTestId('property-card:kalsa')).toBeOnTheScreen();
    expect(mockBackend).toHaveBeenCalledWith('/searchProperties');
  });

  it('filtra come sul sito e offre di azzerare', async () => {
    await render('/search');
    await screen.findByTestId('property-card:kalsa');
    await userEvent.press(screen.getByTestId('filters-button'));
    await press('3+');
    expect(screen.getByRole('button', { name: /Show 1 home/ })).toBeOnTheScreen();
    await press(/Show 1 home/);
    expect(screen.queryByTestId('property-card:kalsa')).toBeNull();
    expect(screen.getByTestId('property-card:mondello')).toBeOnTheScreen();
    await userEvent.press(screen.getByTestId('filters-button'));
    await press('Reset');
    await press(/Show 2 homes/);
    expect(await screen.findByTestId('property-card:kalsa')).toBeOnTheScreen();
  });

  it('nessun risultato: un messaggio e la via d’uscita', async () => {
    houses = [];
    await render('/search?zone=Atlantide');
    expect(await screen.findByText('No homes found')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Show all homes' })).toBeOnTheScreen();
    expect(screen.getByTestId('route:search')).toBeOnTheScreen();
  });

  it('sulla mappa le case senza area pubblica restano in elenco e non diventano un pin esatto', async () => {
    houses = [mondello, exactOnly];
    await render('/search');
    await screen.findByTestId('property-card:mondello');
    await userEvent.press(screen.getByRole('tab', { name: 'Map' }));
    const html = String(screen.getByTestId('webview').props.source.html);
    const config = JSON.parse(html.match(/var CONFIG=(.*);/)![1]);
    expect(config.mode).toBe('pins');
    expect(config.pins).toHaveLength(1);
    expect(config.pins[0]).toMatchObject({ id: 'mondello', lat: 38.2, lng: 13.3, label: '€150' });
    expect(html).not.toContain('38.19999');
    expect(html).not.toContain('"lat":38,');
    expect(screen.getByText('1 home is not shown on the map')).toBeOnTheScreen();
  });
});

describe('Zona', () => {
  it('mostra le case della zona e le altre zone', async () => {
    await render('/zona/palermo-kalsa');
    expect(await screen.findByTestId('property-card:kalsa')).toBeOnTheScreen();
    expect(screen.queryByTestId('property-card:mondello')).toBeNull();
    expect(screen.getByRole('button', { name: /^Mondello, 1 home available/ })).toBeOnTheScreen();
  });

  it('una zona senza case non esiste', async () => {
    await render('/zona/atlantide');
    expect(await screen.findByText('Area not found')).toBeOnTheScreen();
    expect(screen.getByTestId('route:zona/[slug]')).toBeOnTheScreen();
  });
});

describe('Scheda casa', () => {
  it('mostra il nome, il prezzo e un solo «Prenota»', async () => {
    await render('/casa/kalsa');
    expect(await screen.findByText('Kalsa house')).toBeOnTheScreen();
    expect(screen.getAllByRole('button', { name: 'Book' })).toHaveLength(1);
    expect(screen.getByTestId('route:casa/[id]')).toBeOnTheScreen();
  });

  it('«Prenota» porta le date e gli ospiti scelti, e nient’altro', async () => {
    await render(`/casa/kalsa?checkIn=${checkIn}&checkOut=${checkOut}&guests=3`);
    await screen.findByText('Kalsa house');
    await press('Book');
    await waitFor(() => expect(screen).toHavePathname('/prenota/kalsa'));
    expect(screen).toHaveSearchParams({ id: 'kalsa', checkIn, checkOut, guests: '3' });
  });

  it('senza scelte «Prenota» non porta nessun parametro', async () => {
    await render('/casa/kalsa');
    await screen.findByText('Kalsa house');
    await press('Book');
    await waitFor(() => expect(screen).toHavePathname('/prenota/kalsa'));
    expect(screen).toHaveSearchParams({ id: 'kalsa' });
  });

  it('gli ospiti non superano la capienza', async () => {
    await render('/casa/kalsa?guests=9');
    await screen.findByText('Kalsa house');
    await press('Book');
    await waitFor(() => expect(screen).toHavePathname('/prenota/kalsa'));
    expect(screen).toHaveSearchParams({ id: 'kalsa', guests: '4' });
  });

  it('le date cercate che toccano notti occupate vengono tolte, con un avviso', async () => {
    blocked = [{ start: addDays(checkIn, 1), end: addDays(checkIn, 3) }];
    await render(`/casa/kalsa?checkIn=${checkIn}&checkOut=${checkOut}&guests=2`);
    expect((await screen.findAllByText(/are not free for this home/)).length).toBeGreaterThan(0);
    await press('Book');
    await waitFor(() => expect(screen).toHavePathname('/prenota/kalsa'));
    expect(screen).toHaveSearchParams({ id: 'kalsa', guests: '2' });
  });

  it('«Scrivi all’host» apre la nuova conversazione per quella casa', async () => {
    await render('/casa/kalsa');
    await screen.findByText('Kalsa house');
    await press('Message the host');
    await waitFor(() => expect(screen).toHavePathname('/messaggi/nuovo'));
    expect(screen).toHaveSearchParams({ casa: 'kalsa' });
  });

  it('il riquadro apre la sezione nella stessa rotta e la freccia torna al menu', async () => {
    await render('/casa/kalsa');
    await userEvent.press(await screen.findByTestId('hub-tile:rules'));
    expect(screen.getByTestId('route:casa/[id]')).toBeOnTheScreen();
    expect(screen).toHavePathname('/casa/kalsa');
    expect(screen.queryByTestId('hub-tile:rules')).toBeNull();
    expect(screen.getByText('Arrival and terms')).toBeOnTheScreen();
    await press('Back');
    expect(await screen.findByTestId('hub-tile:rules')).toBeOnTheScreen();
    expect(screen).toHavePathname('/casa/kalsa');
  });

  it('la sezione Posizione è un’area approssimata, mai il punto esatto', async () => {
    houses = [mondello];
    await render('/casa/mondello');
    await userEvent.press(await screen.findByTestId('hub-tile:location'));
    const html = String(screen.getByTestId('webview').props.source.html);
    const config = JSON.parse(html.match(/var CONFIG=(.*);/)![1]);
    expect(config).toMatchObject({ mode: 'area', center: { lat: 38.2, lng: 13.3 }, radiusM: 400 });
    expect(html).not.toContain('38.19999');
  });

  it('senza area pubblica non c’è il riquadro Posizione', async () => {
    houses = [exactOnly];
    await render('/casa/solo-esatta');
    await screen.findByTestId('hub-tile:rules');
    expect(screen.queryByTestId('hub-tile:location')).toBeNull();
  });

  it('la disponibilità mostra le notti occupate e non le fa scegliere', async () => {
    // Oggi: la sua cella c'è sempre nel mese che il calendario apre (a fine mese +5 giorni no).
    blocked = [{ start: today, end: addDays(today, 1) }];
    await render('/casa/kalsa');
    await userEvent.press(await screen.findByTestId('hub-tile:availability'));
    const day = await screen.findByTestId(`day-${today}`);
    await waitFor(() => expect(day).toBeDisabled());
    expect(day.props.accessibilityLabel).toMatch(/taken/i);
  });

  it('una casa che non c’è è «non trovata», non un errore', async () => {
    await render('/casa/boh');
    expect(await screen.findByText('Home not found')).toBeOnTheScreen();
    expect(screen.getByTestId('route:casa/[id]')).toBeOnTheScreen();
  });

  it('un errore di rete mostra «Riprova»', async () => {
    failing = true;
    await render('/casa/kalsa');
    expect(await screen.findByText('No connection. Check your network and try again.')).toBeOnTheScreen();
    expect(screen.getByTestId('route:casa/[id]')).toBeOnTheScreen();
    failing = false;
    await press('Try again');
    expect(await screen.findByText('Kalsa house')).toBeOnTheScreen();
  });
});
