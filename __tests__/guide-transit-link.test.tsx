// «Bus e tram» (prossime partenze AMAT) nelle schede: presente a Palermo e nei dintorni serviti, assente per le mete lontane.
import { render, screen, userEvent } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { PlaceCard } from '@/features/guide';
import { AeroportoScreen } from '@/features/guide/worlds/aeroporto';
import { I18nProvider } from '@/i18n';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush, back: jest.fn(), replace: jest.fn(), canGoBack: () => true }) }));
const wrap = (ui: ReactNode) => <I18nProvider deviceTags={['it']}>{ui}</I18nProvider>;

const place = {
  id: 'cappella-palatina',
  name: 'Cappella Palatina',
  zone: 'Palazzo dei Normanni',
  coordinates: { lat: 38.1106, lng: 13.3538 },
  source: 'https://www.fondazionefedericosecondo.it',
  verifiedAt: '2026-12-01',
};

beforeEach(() => mockPush.mockClear());

describe('«Bus e tram» nella PlaceCard', () => {
  it.each([
    ['Palermo centro', { lat: 38.1106, lng: 13.3538 }, true],
    ['Mondello', { lat: 38.1797, lng: 13.3197 }, true],
    ['Monreale', { lat: 38.0817, lng: 13.2889 }, true],
    ['Cefalù', { lat: 38.0394, lng: 14.0219 }, false],
    ['Erice', { lat: 38.0375, lng: 12.5875 }, false],
    ['Segesta', { lat: 37.9414, lng: 12.8325 }, false],
  ])('%s: pulsante %s', async (_name, coordinates, present) => {
    await render(wrap(<PlaceCard place={{ ...place, coordinates }} testID="p" />));
    if (present) expect(screen.getByTestId('p-transit')).toBeOnTheScreen();
    else expect(screen.queryByTestId('p-transit')).toBeNull();
  });

  it('transit={false} lo spegne anche a Palermo', async () => {
    await render(wrap(<PlaceCard place={place} transit={false} testID="p" />));
    expect(screen.queryByTestId('p-transit')).toBeNull();
  });

  it('il tocco apre /guida/partenze con nome e coordinate della meta', async () => {
    await render(wrap(<PlaceCard place={place} testID="p" />));
    await userEvent.press(screen.getByTestId('p-transit'));
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/guida/partenze', params: { name: 'Cappella Palatina', lat: '38.1106', lng: '13.3538' } });
  });
});

describe('mondo aeroporto', () => {
  it('ha «Bus e tram» con meta l’aeroporto', async () => {
    await render(wrap(<AeroportoScreen />));
    await userEvent.press(screen.getByTestId('airport-amat'));
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/guida/partenze', params: { name: 'Aeroporto di Palermo', lat: '38.1861', lng: '13.1042' } });
  });
});
