import { render, screen, userEvent } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import { StyleSheet, Text } from 'react-native';

import { I18nProvider } from '@/i18n';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';

beforeEach(() => jest.clearAllMocks());

const renderIt = (ui: React.ReactElement) => render(<I18nProvider deviceTags={['it']}>{ui}</I18nProvider>);

describe('profondità al tocco', () => {
  it('il pulsante dà un’aptica leggera e chiama onPress', async () => {
    const onPress = jest.fn();
    await renderIt(<Button label="Prenota" onPress={onPress} />);
    await userEvent.press(screen.getByRole('button', { name: 'Prenota' }));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(Haptics.impactAsync).toHaveBeenCalledTimes(1);
  });

  it('disabilitato non vibra', async () => {
    await renderIt(<Button label="Prenota" onPress={jest.fn()} disabled />);
    await userEvent.press(screen.getByRole('button', { name: 'Prenota' }));
    expect(Haptics.impactAsync).not.toHaveBeenCalled();
  });

  it('lo stile passato da fuori resta sul pulsante', async () => {
    await renderIt(<Button label="Cerca" style={{ alignSelf: 'flex-start' }} />);
    expect(StyleSheet.flatten(screen.getByRole('button').props.style).alignSelf).toBe('flex-start');
  });

  it('un errore dell’aptica non rompe il tocco', async () => {
    (Haptics.impactAsync as jest.Mock).mockRejectedValueOnce(new Error('nessun motore'));
    const onPress = jest.fn();
    await renderIt(<Button label="Ok" onPress={onPress} />);
    await userEvent.press(screen.getByRole('button'));
    expect(onPress).toHaveBeenCalled();
  });

  it('una Card con onPress è un pulsante con la sua etichetta', async () => {
    const onPress = jest.fn();
    await renderIt(
      <Card onPress={onPress} accessibilityLabel="Apri la casa">
        <Text>Casa di prova</Text>
      </Card>
    );
    await userEvent.press(screen.getByRole('button', { name: 'Apri la casa' }));
    expect(onPress).toHaveBeenCalled();
    expect(Haptics.impactAsync).toHaveBeenCalled();
  });

  it('una Card senza onPress resta un contenitore', async () => {
    await renderIt(
      <Card testID="card">
        <Text>solo testo</Text>
      </Card>
    );
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByTestId('card')).toBeOnTheScreen();
  });
});
