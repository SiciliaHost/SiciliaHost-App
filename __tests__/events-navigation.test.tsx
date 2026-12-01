// Il ritorno alla scheda «Eventi» dalle schermate di secondo livello, con il router VERO. Un push
// o un replace verso /eventi dallo stack impila un secondo navigatore a schede sotto il primo
// (due barre, e Indietro che porta in posti strani): con un router finto non si vede, qui sì.
// Le barre nascoste dietro quella in primo piano si contano con includeHiddenElements.
import { fireEvent, userEvent } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';

import { getEventDetail } from '@/api';

import { makeEventDetail } from './fixtures/events';

jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), useFonts: () => [true, null] }));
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
jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  getEventDetail: jest.fn(),
  listEvents: async () => [],
  submitEventProposal: async () => ({ ok: true, posterStored: true }),
}));

jest.setTimeout(60_000);

const detail = jest.mocked(getEventDetail);
const eventsBars = () => screen.queryAllByRole('tab', { name: 'Events', includeHiddenElements: true });

async function expectBackOnTheTab() {
  expect(await screen.findByTestId('route:(tabs)/eventi')).toBeOnTheScreen();
  expect(screen).toHavePathname('/eventi');
  expect(eventsBars()).toHaveLength(1);
}

describe('ritorno alla scheda Eventi', () => {
  it('da un evento che non esiste', async () => {
    detail.mockResolvedValue(null);
    await renderRouter('./src/app', { initialUrl: '/eventi/x' });
    await userEvent.press(await screen.findByRole('button', { name: /All events/ }));
    await expectBackOnTheTab();
  });

  it('da un evento concluso', async () => {
    detail.mockResolvedValue(makeEventDetail({ id: 'e', startAt: Date.now() - 9e8, endAt: Date.now() - 8.9e8 }));
    await renderRouter('./src/app', { initialUrl: '/eventi/e' });
    await userEvent.press(await screen.findByRole('link', { name: 'See the upcoming events in Palermo' }));
    await expectBackOnTheTab();
  });

  it('dopo aver proposto un evento', async () => {
    await renderRouter('./src/app', { initialUrl: '/eventi/proponi' });
    await screen.findByTestId('route:eventi/proponi');
    const type = (label: string, text: string) => fireEvent.changeText(screen.getByLabelText(label), text);
    const d = new Date(Date.now() + 40 * 86_400_000);
    await type('Title', 'Concerto di prova');
    await type('Description', 'Una serata inventata per provare il modulo.');
    await userEvent.press(screen.getByRole('checkbox', { name: 'Music' }));
    await type('Venue name', 'Sala Finta');
    await type('Address', 'Via di Prova 1');
    await type('Date', `${String(d.getDate()).padStart(2, '0')}${String(d.getMonth() + 1).padStart(2, '0')}${d.getFullYear()}`);
    await type('Start', '2100');
    await type("Your name or the organiser's", 'Organizzatore Finto');
    await type('Contact email', 'prova@esempio.example');
    await fireEvent(screen.getByRole('switch'), 'valueChange', true);
    await userEvent.press(screen.getByRole('button', { name: 'Submit event' }));
    await userEvent.press(await screen.findByRole('button', { name: /Back to events/i }));
    await expectBackOnTheTab();
  });
});
