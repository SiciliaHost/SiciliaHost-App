// «I miei soggiorni» ha la sua rotta, `/miei-soggiorni` (aperta dal Profilo e dai link a una
// prenotazione); la scheda `/soggiorni` della barra è la ricerca delle case.
import { renderRouter, screen, waitFor } from 'expo-router/testing-library';

jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), useFonts: () => [true, null] }));
jest.mock('@/api/http', () => ({
  ...jest.requireActual('@/api/http'),
  request: () => new Promise(() => undefined),
  getJson: () => new Promise(() => undefined),
  getJsonOrNull: () => new Promise(() => undefined),
}));
jest.mock('firebase/functions', () => ({ getFunctions: () => ({}), httpsCallable: () => () => new Promise(() => undefined) }));
jest.mock('@/api/firebase', () => {
  const auth = () => ({ currentUser: null, authStateReady: async () => undefined, _getPersistenceType: () => 'LOCAL' });
  return { DEFAULT_APP_NAME: '[DEFAULT]', GUEST_HUB_APP_NAME: 'guest-hub', firebaseApp: () => ({}), functionsClient: () => ({}), accountAuth: auth, guestHubAuth: auth };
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

describe('/miei-soggiorni', () => {
  it('si apre con l’intestazione e la freccia, un solo titolo, e l’invito ad accedere', async () => {
    await renderRouter('./src/app', { initialUrl: '/miei-soggiorni' });
    expect(await screen.findByTestId('route:miei-soggiorni')).toBeOnTheScreen();
    expect(screen.getAllByRole('header', { name: 'My stays' })).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Back' })).toBeOnTheScreen();
    // Non è una scheda della barra.
    expect(screen.queryByRole('tab')).toBeNull();
  });

  it('la scheda /soggiorni non è più l’elenco dei soggiorni: è la ricerca delle case', async () => {
    await renderRouter('./src/app', { initialUrl: '/soggiorni' });
    expect(await screen.findByTestId('route:(tabs)/soggiorni')).toBeOnTheScreen();
    expect(screen.getByTestId('search-pill')).toBeOnTheScreen();
    expect(screen.queryByText('My stays')).toBeNull();
    expect(screen.getByRole('tab', { name: 'Search' })).toBeSelected();
  });

  it('da disconnessi il Profilo non offre «I miei soggiorni»', async () => {
    await renderRouter('./src/app', { initialUrl: '/profilo' });
    await screen.findByTestId('route:(tabs)/profilo');
    await waitFor(() => expect(screen.getByTestId('hub-tile:language')).toBeOnTheScreen());
    expect(screen.queryByTestId('hub-tile:stays')).toBeNull();
  });
});
