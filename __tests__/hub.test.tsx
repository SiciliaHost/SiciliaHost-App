import { act, render, screen, userEvent } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { BackHandler, Text } from 'react-native';

import { I18nProvider } from '@/i18n';
import { Hub, HubTile, type HubSection } from '@/ui/hub/Hub';
import { hubColumns, hubTileAccessibilityLabel, hubTileWidth, previewLines, visibleSections } from '@/ui/hub/hubLogic';

const mockBack = jest.fn();
const mockSetOptions = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ back: mockBack, replace: jest.fn(), canGoBack: () => true }),
  useNavigation: () => ({ setOptions: mockSetOptions }),
  useFocusEffect: (effect: () => void | (() => void)) => require('react').useEffect(effect, [effect]),
}));

describe('logica del menu a riquadri', () => {
  it.each([
    [350, 1, 2],
    [350, 1.5, 1],
    [350, 3, 1],
    [700, 1, 4],
    [100, 1, 1],
  ])('larghezza %i con testo %sx: %i colonne', (width, fontScale, columns) => {
    expect(hubColumns(width, fontScale, 12)).toBe(columns);
  });

  it('divide la larghezza tra le colonne tolti gli spazi', () => {
    expect(hubTileWidth(350, 2, 12)).toBe(169);
    expect(hubTileWidth(350, 1, 12)).toBe(350);
  });

  it('nasconde le sezioni non visibili e conserva l’ordine', () => {
    expect(visibleSections([{ key: 'a' }, { key: 'b', visible: false }, { key: 'c', visible: true }]).map((s) => s.key)).toEqual(['a', 'c']);
  });

  it('tiene al massimo due righe di anteprima, senza vuoti', () => {
    expect(previewLines(['  ', 'Rete: Casa', null, undefined, false, ' due ', 'tre'])).toEqual(['Rete: Casa', 'due']);
  });

  it('l’etichetta accessibile dice titolo, anteprima e avviso', () => {
    expect(hubTileAccessibilityLabel('Wi-Fi', { lines: ['Rete: Casa'], alert: 'Manca la password' })).toBe(
      'Wi-Fi. Rete: Casa. Manca la password'
    );
  });
});

const sections: HubSection[] = [
  { key: 'wifi', title: 'Wi-Fi', icon: 'wifi', preview: { lines: ['Rete: Prova'] }, content: () => <Text>contenuto wifi</Text> },
  { key: 'rules', title: 'Regole', icon: 'rules', preview: { lines: [], alert: 'Da leggere' }, content: () => <Text>contenuto regole</Text> },
  { key: 'secret', title: 'Nascosta', icon: 'info', preview: { lines: [] }, visible: false, content: () => null },
];

const wrap = (ui: ReactNode) => <I18nProvider deviceTags={['it']}>{ui}</I18nProvider>;

type BackPressHandler = Parameters<typeof BackHandler.addEventListener>[1];
let hardwareBack: BackPressHandler[] = [];
beforeEach(() => {
  jest.clearAllMocks();
  hardwareBack = [];
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, handler) => {
    hardwareBack.push(handler);
    return { remove: () => (hardwareBack = hardwareBack.filter((h) => h !== handler)) };
  });
});

describe('Hub', () => {
  it('mostra i riquadri visibili con anteprima e avviso, più header e footer', async () => {
    await render(wrap(<Hub testID="h" title="Il tuo soggiorno" sections={sections} header={<Text>testata</Text>} footer={<Text>piede</Text>} />));
    expect(screen.getByRole('button', { name: 'Wi-Fi. Rete: Prova' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Regole. Da leggere' })).toBeOnTheScreen();
    expect(screen.queryByText('Nascosta')).toBeNull();
    for (const text of ['testata', 'piede', 'Il tuo soggiorno']) expect(screen.getByText(text)).toBeOnTheScreen();
    expect(screen.queryByText('contenuto wifi')).toBeNull();
    expect(screen.getByTestId('h')).toBeOnTheScreen();
  });

  it('apre la sezione a tutta pagina e la freccia torna al menu, non indietro di rotta', async () => {
    const onOpenChange = jest.fn();
    await render(wrap(<Hub testID="h" sections={sections} onOpenChange={onOpenChange} />));
    await userEvent.press(screen.getByRole('button', { name: /Wi-Fi/ }));
    expect(screen.getByText('contenuto wifi')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /Regole/ })).toBeNull();
    expect(screen.getByTestId('h')).toBeOnTheScreen();
    expect(onOpenChange).toHaveBeenLastCalledWith('wifi');

    await userEvent.press(screen.getByRole('button', { name: 'Indietro' }));
    expect(screen.getByRole('button', { name: /Regole/ })).toBeOnTheScreen();
    expect(mockBack).not.toHaveBeenCalled();
    expect(onOpenChange).toHaveBeenLastCalledWith(null);
  });

  it('al menu la freccia lascia la schermata', async () => {
    await render(wrap(<Hub sections={sections} />));
    await userEvent.press(screen.getByRole('button', { name: 'Indietro' }));
    expect(mockBack).toHaveBeenCalled();
  });

  it('il tasto Indietro di Android chiude la sezione; al menu non viene intercettato', async () => {
    await render(wrap(<Hub sections={sections} />));
    expect(hardwareBack).toHaveLength(0);
    await userEvent.press(screen.getByRole('button', { name: /Wi-Fi/ }));
    expect(hardwareBack).toHaveLength(1);
    let handled: unknown;
    await act(() => {
      handled = hardwareBack[0]({} as never);
    });
    expect(handled).toBe(true);
    expect(screen.queryByText('contenuto wifi')).toBeNull();
    expect(hardwareBack).toHaveLength(0);
  });

  it('con una sezione aperta sospende lo scorrimento-indietro di iOS e poi lo ripristina', async () => {
    await render(wrap(<Hub sections={sections} />));
    expect(mockSetOptions).not.toHaveBeenCalled();
    await userEvent.press(screen.getByRole('button', { name: /Wi-Fi/ }));
    expect(mockSetOptions).toHaveBeenLastCalledWith({ gestureEnabled: false });
    await userEvent.press(screen.getByRole('button', { name: 'Indietro' }));
    expect(mockSetOptions).toHaveBeenLastCalledWith({ gestureEnabled: true });
  });

  it('può essere controllato dall’esterno; una sezione sparita riporta al menu', async () => {
    const view = await render(wrap(<Hub sections={sections} open="rules" />));
    expect(screen.getByText('contenuto regole')).toBeOnTheScreen();
    await view.rerender(wrap(<Hub sections={sections} open="secret" />));
    expect(screen.getByRole('button', { name: /Wi-Fi/ })).toBeOnTheScreen();
  });

  it('HubTile da sola si preme', async () => {
    const onPress = jest.fn();
    await render(wrap(<HubTile title="Lingua" icon="globe" preview={{ lines: ['Italiano'] }} onPress={onPress} />));
    await userEvent.press(screen.getByRole('button', { name: 'Lingua. Italiano' }));
    expect(onPress).toHaveBeenCalled();
  });
});
