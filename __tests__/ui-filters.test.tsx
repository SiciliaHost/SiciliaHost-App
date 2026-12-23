// I filtri in finestra: pulsante, pillole attive, foglio.
import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { I18nProvider } from '@/i18n';
import { ActiveFilters, AppText, FilterGroup, FiltersButton, FiltersSheet, Sheet } from '@/ui';

jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), useFonts: () => [true, null] }));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

const ui = (node: ReactNode, language = 'it') => <I18nProvider deviceTags={[language]}>{node}</I18nProvider>;

it('il pulsante dice quanti filtri sono attivi e apre', async () => {
  const onPress = jest.fn();
  const view = await render(ui(<FiltersButton count={0} onPress={onPress} />));
  await fireEvent.press(screen.getByRole('button', { name: 'Filtri' }));
  expect(onPress).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('button', { name: 'Filtri' })).not.toBeSelected();
  await view.rerender(ui(<FiltersButton count={2} onPress={onPress} />));
  expect(screen.getByRole('button', { name: 'Filtri (2)' })).toBeSelected();
});

it('le pillole attive si tolgono con un tocco; senza filtri non c’è nulla', async () => {
  const onRemove = jest.fn();
  const onReset = jest.fn();
  const view = await render(ui(<ActiveFilters testID="active" items={[{ id: 'sea', label: 'Mare', onRemove }]} onReset={onReset} />));
  await fireEvent.press(screen.getByRole('button', { name: 'Togli il filtro Mare' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Azzera' }));
  expect(onRemove).toHaveBeenCalledTimes(1);
  expect(onReset).toHaveBeenCalledTimes(1);
  await view.rerender(ui(<ActiveFilters testID="active" items={[]} onReset={onReset} />));
  expect(screen.queryByTestId('active')).toBeNull();
});

it('il foglio: «Azzera» spento a zero, «Mostra N» chiude', async () => {
  const onClose = jest.fn();
  const onReset = jest.fn();
  const sheet = (count: number) =>
    ui(
      <FiltersSheet testID="sheet" count={count} resultLabel="Mostra 12 luoghi" onClose={onClose} onReset={onReset}>
        <FilterGroup title="Tema">
          <AppText>Barocco</AppText>
        </FilterGroup>
      </FiltersSheet>
    );
  const view = await render(sheet(0));
  expect(screen.getByRole('header', { name: 'Tema' })).toBeOnTheScreen();
  expect(screen.getByText('Barocco')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Azzera' })).toBeDisabled();
  await view.rerender(sheet(1));
  await fireEvent.press(screen.getByRole('button', { name: 'Azzera' }));
  expect(onReset).toHaveBeenCalledTimes(1);
  expect(onClose).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Mostra 12 luoghi' }));
  expect(onClose).toHaveBeenCalledTimes(1);
});

it('il foglio di `@/ui` si chiude con «Chiudi», nella lingua scelta', async () => {
  const onClose = jest.fn();
  await render(
    ui(
      <Sheet title="Titolo" onClose={onClose}>
        <AppText>corpo</AppText>
      </Sheet>,
      'en'
    )
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
  expect(onClose).toHaveBeenCalledTimes(1);
});
