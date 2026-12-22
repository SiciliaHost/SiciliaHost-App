// Le azioni delle schede sono cerchi con la sola icona: nome accessibile, suggerimento a pressione
// lunga, area di tocco di almeno 44 pt, tutte sulla stessa riga (che va a capo senza tagli).
import { act, render, screen, userEvent } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import type { ReactNode } from 'react';

import { PlaceCard } from '@/features/guide';
import { I18nProvider } from '@/i18n';
import { RoundAction, RoundActionRow } from '@/ui';

jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), useFonts: () => [true, null] }));
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush, back: jest.fn(), replace: jest.fn(), canGoBack: () => true }) }));
const wrap = (ui: ReactNode) => <I18nProvider deviceTags={['it']}>{ui}</I18nProvider>;

const place = {
  id: 'cappella-palatina',
  name: 'Cappella Palatina',
  zone: 'Palazzo dei Normanni',
  coordinates: { lat: 38.1106, lng: 13.3538 },
  phone: '+390917054879',
  officialUrl: 'https://www.federicosecondo.org/visita/',
  source: 'https://www.federicosecondo.org/visita/',
  verifiedAt: '2026-12-01',
};

describe('azioni circolari', () => {
  it('la scheda ha mappa, bus e tram, sito e chiamata, ognuno con nome e suggerimento', async () => {
    await render(wrap(<PlaceCard place={place} testID="p" />));
    for (const [name, hint] of [
      ['Mappa e come arrivare', /Cappella Palatina sulla mappa/],
      ['Bus e tram: prossime partenze', /orari AMAT/],
      ['Sito ufficiale', /sito ufficiale/],
      ['Chiama', /conferma/],
    ] as const) {
      const button = screen.getByRole('button', { name });
      expect(button).toBeOnTheScreen();
      expect(button.props.accessibilityHint).toMatch(hint);
    }
  });

  it('la mappa si apre nell’app, non nelle Mappe del telefono', async () => {
    await render(wrap(<PlaceCard place={place} testID="p" />));
    await userEvent.press(screen.getByTestId('p-map'));
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/mappa', params: { name: 'Cappella Palatina', lat: '38.1106', lng: '13.3538' } });
  });

  it('i cerchi sono di almeno 44 pt e stanno nella stessa riga che va a capo', async () => {
    await render(wrap(<PlaceCard place={place} testID="p" />));
    const circle = StyleSheet.flatten(screen.getByTestId('p-map').props.style);
    expect(circle.width).toBeGreaterThanOrEqual(44);
    expect(circle.height).toBeGreaterThanOrEqual(44);
    expect(circle.borderRadius).toBeGreaterThanOrEqual(circle.width as number);
    expect(StyleSheet.flatten(screen.getByTestId('p-actions').props.style)).toMatchObject({ flexDirection: 'row', flexWrap: 'wrap' });
  });

  it('a pressione lunga si legge il nome sotto la riga, e poi sparisce', async () => {
    jest.useFakeTimers();
    try {
      const press = jest.fn();
      await render(
        wrap(
          <RoundActionRow testID="row">
            <RoundAction icon="phone" label="Chiama" onPress={press} testID="a" />
          </RoundActionRow>
        )
      );
      expect(screen.queryByTestId('row-hint')).toBeNull();
      await userEvent.longPress(screen.getByTestId('a'));
      expect(screen.getByTestId('row-hint')).toHaveTextContent('Chiama');
      expect(press).not.toHaveBeenCalled();
      await act(async () => {
        await jest.advanceTimersByTimeAsync(3000);
      });
      expect(screen.queryByTestId('row-hint')).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });

  it('un tocco breve esegue l’azione', async () => {
    const press = jest.fn();
    await render(wrap(<RoundAction icon="globe" label="Sito" onPress={press} />));
    await userEvent.press(screen.getByRole('button', { name: 'Sito' }));
    expect(press).toHaveBeenCalledTimes(1);
  });
});
