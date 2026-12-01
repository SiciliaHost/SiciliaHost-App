import { render, screen, userEvent } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import type { ComponentProps } from 'react';
import { StyleSheet, Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { I18nProvider } from '@/i18n';
import { Screen } from '@/ui/Screen';
import { PillTabBar } from '@/ui/tabbar/PillTabBar';
import { TabBarInsetProvider, tabBarBottomOffset, tabBarInset } from '@/ui/tabbar/TabBarInset';

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const titles = ['Esplora', 'Eventi', 'Soggiorni', 'Profilo'];

function barProps(index = 0, extra: { badge?: number; prevent?: boolean } = {}) {
  const routes = titles.map((title) => ({ key: `k-${title}`, name: title.toLowerCase() }));
  const emit = jest.fn((_event: { type: string; target: string }) => ({ defaultPrevented: !!extra.prevent }));
  const navigateToTab = jest.fn();
  const descriptors = Object.fromEntries(
    routes.map((route, i) => [
      route.key,
      {
        options: {
          title: titles[i],
          tabBarBadge: i === 3 ? extra.badge : undefined,
          tabBarIcon: ({ color }: { color: string }) => <Text>{`icona ${titles[i]} ${color}`}</Text>,
        },
      },
    ])
  );
  const props = { state: { index, routes }, descriptors, emitter: { emit }, navigateToTab, insets: metrics.insets };
  return { props: props as unknown as ComponentProps<typeof PillTabBar>, emit, navigateToTab };
}

const renderBar = async (index?: number, extra?: { badge?: number; prevent?: boolean }) => {
  const setup = barProps(index, extra);
  await render(
    <I18nProvider deviceTags={['it']}>
      <PillTabBar {...setup.props} />
    </I18nProvider>
  );
  return setup;
};

beforeEach(() => jest.clearAllMocks());

describe('PillTabBar', () => {
  it('ogni voce è una scheda con la sua etichetta, anche quando non la mostra', async () => {
    await renderBar(1);
    for (const title of titles) expect(screen.getByRole('tab', { name: title })).toBeOnTheScreen();
    expect(screen.getByRole('tab', { name: 'Eventi' })).toBeSelected();
    expect(screen.getByRole('tab', { name: 'Esplora' })).not.toBeSelected();
  });

  it('solo la voce attiva mostra l’etichetta, su una riga con l’ellissi', async () => {
    await renderBar(1);
    expect(screen.getByText('Eventi', { includeHiddenElements: true }).props.numberOfLines).toBe(1);
    for (const title of ['Esplora', 'Soggiorni', 'Profilo']) {
      expect(screen.queryByText(title, { includeHiddenElements: true })).toBeNull();
    }
  });

  it('l’icona attiva è in calce sull’indicatore ombra, mai corallo', async () => {
    await renderBar(0);
    expect(screen.getByText('icona Esplora #FBF5E9', { includeHiddenElements: true })).toBeTruthy();
    const indicator = screen.getByTestId('tab-indicator', { includeHiddenElements: true });
    expect(StyleSheet.flatten(indicator.props.style).backgroundColor).toBe('#211E18');
  });

  it('toccare un’altra voce cambia scheda con un’aptica leggera', async () => {
    const { emit, navigateToTab } = await renderBar(0);
    await userEvent.press(screen.getByRole('tab', { name: 'Profilo' }));
    expect(emit).toHaveBeenCalledWith({ type: 'tabPress', target: 'k-Profilo', canPreventDefault: true });
    expect(navigateToTab).toHaveBeenCalledWith('k-Profilo');
    expect(Haptics.selectionAsync).toHaveBeenCalledTimes(1);
  });

  it('toccare la voce attiva avvisa la schermata senza navigare né vibrare', async () => {
    const { emit, navigateToTab } = await renderBar(0);
    await userEvent.press(screen.getByRole('tab', { name: 'Esplora' }));
    expect(emit).toHaveBeenCalled();
    expect(navigateToTab).not.toHaveBeenCalled();
    expect(Haptics.selectionAsync).not.toHaveBeenCalled();
  });

  it('rispetta chi blocca l’evento', async () => {
    const { navigateToTab } = await renderBar(0, { prevent: true });
    await userEvent.press(screen.getByRole('tab', { name: 'Eventi' }));
    expect(navigateToTab).not.toHaveBeenCalled();
  });

  it('il numero da leggere si vede ed entra nell’etichetta', async () => {
    await renderBar(0, { badge: 3 });
    expect(screen.getByRole('tab', { name: 'Profilo, 3' })).toBeOnTheScreen();
    expect(screen.getByText('3', { includeHiddenElements: true })).toBeTruthy();
  });
});

describe('spazio sotto la barra', () => {
  it('somma altezza della barra, distanza dal bordo e respiro', () => {
    expect(tabBarBottomOffset(0)).toBe(12);
    expect(tabBarBottomOffset(34)).toBe(38);
    expect(tabBarInset(58, 34)).toBe(58 + 38 + 8);
  });

  const inside = (ui: React.ReactNode) => (
    <SafeAreaProvider initialMetrics={metrics}>
      <TabBarInsetProvider>{ui}</TabBarInsetProvider>
    </SafeAreaProvider>
  );
  const paddingOf = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID).props.style).paddingBottom;

  it('nelle schede lo riserva Screen, anche se la schermata ha un proprio paddingBottom', async () => {
    await render(inside(<Screen testID="s" contentStyle={{ paddingBottom: 0 }} />));
    expect(paddingOf('screen-content')).toBe(tabBarInset(58, 34) + 12);
    // Il bordo inferiore è della barra: la SafeAreaView non lo somma una seconda volta.
    expect(screen.getByTestId('s').props.edges.bottom).toBe('off');
  });

  it('con lo scorrimento lo mette nel contenuto che scorre', async () => {
    await render(inside(<Screen scroll />));
    const style = StyleSheet.flatten(screen.getByTestId('screen-scroll').props.contentContainerStyle);
    expect(style.paddingBottom).toBe(tabBarInset(58, 34) + 12);
  });

  it('chi gestisce da sé una lista può chiedere di non averlo', async () => {
    await render(inside(<Screen tabBarInset="none" />));
    expect(paddingOf('screen-content')).toBe(24);
  });

  it('fuori dalle schede non aggiunge nulla e tiene il bordo inferiore', async () => {
    await render(<Screen testID="s" />);
    expect(screen.getByTestId('s').props.edges.bottom).toBe('additive');
    expect(paddingOf('screen-content')).toBe(24);
  });
});
