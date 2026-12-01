// Senza lingua scelta e con un telefono di prova la lingua è l'inglese.
// La rotta vera /guida/partenze: conserva testID="route:guida/partenze" in ogni stato.
import { renderRouter, screen } from 'expo-router/testing-library';

jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), useFonts: () => [true, null] }));
jest.setTimeout(30_000);
jest.mock('@/api/http', () => {
  const never = () => new Promise(() => undefined);
  return { ...jest.requireActual('@/api/http'), request: never, getJson: never, getJsonOrNull: never };
});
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
// Il telefono: il permesso non è mai stato chiesto.
jest.mock('@/features/transit/location', () => ({
  LocationError: class extends Error {},
  readPermission: async () => 'undetermined',
  askPermission: async () => 'undetermined',
  readPosition: () => new Promise(() => undefined),
}));

it('con la meta nei parametri mostra la spiegazione del permesso', async () => {
  await renderRouter('./src/app', { initialUrl: '/guida/partenze?name=Teatro%20Massimo&lat=38.1203&lng=13.3573' });
  expect(await screen.findByTestId('route:guida/partenze')).toBeOnTheScreen();
  expect(await screen.findByText('To Teatro Massimo')).toBeOnTheScreen();
  expect(await screen.findByText('Stops near you')).toBeOnTheScreen();
});

it('senza meta ha comunque il suo testID e lo dice', async () => {
  await renderRouter('./src/app', { initialUrl: '/guida/partenze' });
  expect(await screen.findByTestId('route:guida/partenze')).toBeOnTheScreen();
  expect(await screen.findByText('We don’t know where you want to go')).toBeOnTheScreen();
});
