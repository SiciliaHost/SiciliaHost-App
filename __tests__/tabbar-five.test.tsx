// La pillola a cinque voci (Esplora · Palermo · Eventi · Soggiorni · Profilo) su telefoni stretti e
// con il carattere grande: le cinque icone ci stanno e la voce attiva non diventa «Sogg…».
import { render, screen } from '@testing-library/react-native';
import type { ComponentProps } from 'react';
import { Dimensions, StyleSheet, Text } from 'react-native';

import { I18nProvider } from '@/i18n';
import { PillTabBar } from '@/ui/tabbar/PillTabBar';

const ORIGINAL = Dimensions.get('window');
const titles = ['Esplora', 'Palermo', 'Eventi', 'Soggiorni', 'Profilo'];

function props(index: number) {
  const routes = titles.map((title) => ({ key: `k-${title}`, name: title.toLowerCase() }));
  const descriptors = Object.fromEntries(
    routes.map((route, i) => [route.key, { options: { title: titles[i], tabBarIcon: () => <Text>{`icona ${titles[i]}`}</Text> } }])
  );
  const all = { state: { index, routes }, descriptors, emitter: { emit: jest.fn(() => ({ defaultPrevented: false })) }, navigateToTab: jest.fn(), insets: { top: 0, left: 0, right: 0, bottom: 0 } };
  return all as unknown as ComponentProps<typeof PillTabBar>;
}

const bar = (index: number) =>
  render(
    <I18nProvider deviceTags={['it']}>
      <PillTabBar {...props(index)} />
    </I18nProvider>
  );

const setWindow = (width: number, fontScale: number) => Dimensions.set({ window: { ...ORIGINAL, width, height: 800, fontScale } });
afterAll(() => Dimensions.set({ window: ORIGINAL }));

describe('pillola a cinque voci', () => {
  it.each([
    [320, 1],
    [320, 2],
    [360, 1],
    [360, 2],
    [437, 2],
  ])('a %i dp con testo %sx tutte e cinque le voci sono schede da 48', async (width, fontScale) => {
    setWindow(width, fontScale);
    await bar(1);
    for (const title of titles) {
      const tab = screen.getByRole('tab', { name: title });
      expect(tab).toBeOnTheScreen();
      expect(StyleSheet.flatten(tab.props.style).minWidth).toBe(48);
      expect(StyleSheet.flatten(tab.props.style).minHeight).toBe(48);
    }
    expect(screen.getByRole('tab', { name: 'Palermo' })).toBeSelected();
  });

  it('a 320 dp la voce attiva è solo icona (nessuna etichetta accorciata), l’etichetta resta accessibile', async () => {
    setWindow(320, 1);
    await bar(3);
    expect(screen.queryByText('Soggiorni', { includeHiddenElements: true })).toBeNull();
    expect(screen.getByRole('tab', { name: 'Soggiorni' })).toBeSelected();
  });

  it('a 390 dp la voce attiva mostra l’etichetta intera su una riga', async () => {
    setWindow(390, 1);
    await bar(3);
    const label = screen.getByText('Soggiorni', { includeHiddenElements: true });
    expect(label.props.numberOfLines).toBe(1);
  });

  it('la pillola si avvicina ai bordi sui telefoni stretti', async () => {
    setWindow(320, 1);
    const { toJSON } = await bar(0);
    const dock = (toJSON() as unknown as { props: { style: unknown } }).props.style;
    const style = StyleSheet.flatten(dock as never) as { left: number; right: number };
    expect(style.left).toBe(12);
    expect(style.right).toBe(12);
  });
});
