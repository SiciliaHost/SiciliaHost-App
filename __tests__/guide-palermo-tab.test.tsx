// La scheda «Palermo»: la Guida di Palermo nella barra, con i sei pulsanti; `/guida` e
// `/guida/<mondo>` (i link profondi) continuano ad aprire le stesse schermate.
import { userEvent } from '@testing-library/react-native';
import { renderRouter, screen, waitFor } from 'expo-router/testing-library';

import { GUIDE_WORLD_IDS } from '@/features/guide';
import { rewriteSitePath } from '@/linking/rewrite';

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

describe('scheda Palermo', () => {
  it('è la seconda della barra: Esplora · Palermo · Eventi · Soggiorni · Profilo', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    await screen.findByTestId('route:(tabs)/index');
    const tabs = screen.getAllByRole('tab').map((tab) => tab.props.accessibilityLabel);
    expect(tabs).toEqual(['Explore', 'Palermo', 'Events', 'Stays', 'Profile']);
  });

  it('toccarla apre la Guida con i sei pulsanti, selezionata, senza intestazione di sistema', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    await userEvent.press(await screen.findByRole('tab', { name: 'Palermo' }));
    expect(await screen.findByTestId('route:(tabs)/guida')).toBeOnTheScreen();
    expect(screen).toHavePathname('/guida');
    expect(screen.getByRole('tab', { name: 'Palermo' })).toBeSelected();
    for (const world of GUIDE_WORLD_IDS) expect(screen.getByTestId(`guide-tile:${world}`)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Back' })).toBeNull();
    expect(screen.getByRole('header', { name: /Palermo/ })).toBeOnTheScreen();
  });

  it.each([
    ['catalog', 'route:guida/luoghi', '/guida/luoghi'],
    ['routes', 'route:guida/percorsi', '/guida/percorsi'],
    ['day', 'route:guida/giornata', '/guida/giornata'],
  ])('sotto i mondi, la porta «%s» apre la sua pagina', async (key, route, path) => {
    await renderRouter('./src/app', { initialUrl: '/guida' });
    await screen.findByTestId('route:(tabs)/guida');
    await userEvent.press(screen.getByTestId(`guide-shortcut:${key}`));
    expect(await screen.findByTestId(route)).toBeOnTheScreen();
    expect(screen).toHavePathname(path);
  });

  it('il link siciliahost://guida apre la scheda, con la barra', async () => {
    expect(rewriteSitePath('siciliahost://guida')).toBe('siciliahost://guida');
    await renderRouter('./src/app', { initialUrl: '/guida' });
    expect(await screen.findByTestId('route:(tabs)/guida')).toBeOnTheScreen();
    expect(screen.getByRole('tab', { name: 'Palermo' })).toBeSelected();
  });

  it.each(GUIDE_WORLD_IDS.map((world) => [world]))('/guida/%s apre il mondo, e indietro riporta alla scheda', async (world) => {
    await renderRouter('./src/app', { initialUrl: `/guida/${world}` });
    expect(await screen.findByTestId(`route:guida/${world}`)).toBeOnTheScreen();
    expect(screen).toHavePathname(`/guida/${world}`);
  });

  it('da un mondo la freccia indietro riporta alla scheda Palermo', async () => {
    await renderRouter('./src/app', { initialUrl: '/' });
    await userEvent.press(await screen.findByRole('tab', { name: 'Palermo' }));
    await userEvent.press(await screen.findByTestId('guide-tile:cibo'));
    expect(await screen.findByTestId('route:guida/cibo')).toBeOnTheScreen();
    await userEvent.press(screen.getByRole('button', { name: 'Back' }));
    await waitFor(() => expect(screen.getByTestId('route:(tabs)/guida')).toBeOnTheScreen());
    expect(screen).toHavePathname('/guida');
  });
});
