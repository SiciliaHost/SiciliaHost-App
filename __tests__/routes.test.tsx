// Ogni riga della tabella §6 della specifica deve avere la sua rotta. Il test monta le rotte
// VERE di src/app. Le aree sostituiscono i segnaposto: la schermata nuova deve conservare
// testID="route:<file>" sul contenitore, in ogni suo stato (anche mentre carica). Le aree NON
// modificano questo file: qui tutto il backend è già finto e non risponde mai, quindi ogni
// schermata resta in caricamento.
import { userEvent } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';

jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), useFonts: () => [true, null] }));
// La rete: promesse che non si risolvono mai (niente timer né aggiornamenti dopo il test).
jest.mock('@/api/http', () => {
  const never = () => new Promise(() => undefined);
  return { ...jest.requireActual('@/api/http'), request: never, getJson: never, getJsonOrNull: never };
});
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

const ROUTES: [path: string, file: string][] = [
  // Area A
  ['/', '(tabs)/index'],
  ['/search', 'search'],
  ['/zona/palermo-kalsa', 'zona/[slug]'],
  ['/casa/abc', 'casa/[id]'],
  // Area B
  ['/prenota/abc', 'prenota/[id]'],
  ['/prenotazione-inviata', 'prenotazione-inviata'],
  ['/pagamento/b1?t=segreto', 'pagamento/[bookingId]'],
  // Area C
  ['/accedi', 'accedi'],
  ['/registrati', 'registrati'],
  ['/soggiorni', '(tabs)/soggiorni'],
  ['/profilo', '(tabs)/profilo'],
  ['/messaggi', 'messaggi/index'],
  ['/messaggi/c1', 'messaggi/[id]'],
  ['/messaggi/nuovo?casa=abc', 'messaggi/nuovo'],
  // Area D
  ['/hub/b1', 'hub/[bookingId]'],
  ['/guest/CODICE', 'guest/[code]'],
  ['/eventi', '(tabs)/eventi'],
  ['/eventi/e1', 'eventi/[id]'],
  ['/eventi/proponi', 'eventi/proponi'],
  ['/esperienze', 'esperienze'],
  ['/assistenza', 'assistenza'],
  ['/privacy', 'privacy'],
  ['/termini', 'termini'],
  ['/cookie', 'cookie'],
  ['/diventa-host', 'diventa-host'],
  // Schermate di prova
  ['/dev/mappa', 'dev/mappa'],
  ['/dev/hub', 'dev/hub'],
  ['/dev/barra', 'dev/barra'],
];

// A cache fredda (CI, worktree appena creato) il primo render compila tutta l'app al volo e
// supera i 5 secondi predefiniti.
jest.setTimeout(30_000);

describe('rotte', () => {
  it.each(ROUTES)('%s apre %s', async (path, file) => {
    await renderRouter('./src/app', { initialUrl: path });
    expect(await screen.findByTestId(`route:${file}`)).toBeOnTheScreen();
  });

  it('mostra la barra con le cinque schede, e le schede principali non hanno intestazione', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    await screen.findByTestId('route:(tabs)/index');
    for (const label of ['Explore', 'Palermo', 'Events', 'Stays', 'Profile']) expect(screen.getByRole('tab', { name: label })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Back' })).toBeNull();
  });

  it('toccando una voce della pillola si cambia scheda (con il router vero)', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    await screen.findByTestId('route:(tabs)/index');
    await userEvent.press(screen.getByRole('tab', { name: 'Events' }));
    expect(await screen.findByTestId('route:(tabs)/eventi')).toBeOnTheScreen();
    expect(screen).toHavePathname('/eventi');
    expect(screen.getByRole('tab', { name: 'Events' })).toBeSelected();
  });

  it('il menu a riquadri apre e chiude una sezione senza cambiare rotta', async () => {
    await renderRouter('./src/app', { initialUrl: '/dev/hub' });
    await screen.findByTestId('route:dev/hub');
    await userEvent.press(screen.getByRole('button', { name: /^Wi-Fi/ }));
    expect(screen.getByText('Rete: Casa-di-prova')).toBeOnTheScreen();
    expect(screen).toHavePathname('/dev/hub');
    await userEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('button', { name: /^Wi-Fi/ })).toBeOnTheScreen();
    expect(screen).toHavePathname('/dev/hub');
  });

  it('un percorso sconosciuto mostra la pagina «non trovata» tradotta', async () => {
    await renderRouter('./src/app', { initialUrl: '/non-esiste' });
    expect(await screen.findByTestId('route:+not-found')).toBeOnTheScreen();
    expect(screen.getByText('Page not found')).toBeOnTheScreen();
  });

  it('dev/formati mostra plurali, data, prezzo e stato di Auth in it ed en', async () => {
    await renderRouter('./src/app', { initialUrl: '/dev/formati' });
    await screen.findByTestId('route:dev/formati');
    for (const text of ['1 notte · 3 notti', '1 night · 3 nights']) expect(screen.getByText(text)).toBeOnTheScreen();
    expect(screen.getByText(/martedì 1 dicembre 2026.*19:30/)).toBeOnTheScreen();
    expect(screen.getByText(/Tuesday, December 1, 2026.*07:30\sPM/)).toBeOnTheScreen();
    expect(screen.getByText(/^1234,50\s€$/)).toBeOnTheScreen();
    expect(screen.getByText('€1,234.50')).toBeOnTheScreen();
    expect(screen.getByText('Giorno di Roma (en-CA): 2026-12-01')).toBeOnTheScreen();
    expect(screen.getByText('Plurale pl: 2 noce · 5 nocy')).toBeOnTheScreen();
    expect(await screen.findAllByText(/persistenza LOCAL · nessun utente/)).toHaveLength(2);
    expect(screen.getByText(/AsyncStorage: scrittura e lettura OK/)).toBeOnTheScreen();
  });
});
