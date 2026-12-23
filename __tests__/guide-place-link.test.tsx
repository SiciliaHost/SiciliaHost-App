// Il nome di un luogo è un collegamento alla sua scheda, salvo dentro la scheda stessa.
import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { catalogPlace } from '@/features/guide/catalog/data';
import { CurrentPlaceProvider, PlaceLink } from '@/features/guide/components/PlaceLink';
import { I18nProvider } from '@/i18n';

jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), useFonts: () => [true, null] }));
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));

const id = 'palazzo-normanni';
const name = catalogPlace(id)!.name;
const ui = (node: ReactNode) => <I18nProvider deviceTags={['it']}>{node}</I18nProvider>;

beforeEach(() => mockPush.mockClear());

it('il nome porta alla scheda del luogo', async () => {
  await render(ui(<PlaceLink id={id} />));
  await fireEvent.press(screen.getByRole('link', { name }));
  expect(mockPush).toHaveBeenCalledWith({ pathname: '/guida/luogo/[id]', params: { id } });
});

it('accetta un testo proprio', async () => {
  await render(ui(<PlaceLink id={id}>La reggia</PlaceLink>));
  expect(screen.getByRole('link', { name: 'La reggia' })).toBeOnTheScreen();
});

it('dentro la sua scheda è testo semplice; gli altri luoghi restano link', async () => {
  await render(
    ui(
      <CurrentPlaceProvider id={id}>
        <PlaceLink id={id} />
        <PlaceLink id="fontana-pretoria" />
      </CurrentPlaceProvider>
    )
  );
  expect(screen.getByText(name)).toBeOnTheScreen();
  expect(screen.queryByRole('link', { name })).toBeNull();
  expect(screen.getByRole('link', { name: catalogPlace('fontana-pretoria')!.name })).toBeOnTheScreen();
});

it('un id senza scheda: il testo resta testo, senza testo non c’è nulla', async () => {
  await render(
    ui(
      <>
        <PlaceLink id="non-esiste">Un posto</PlaceLink>
        <PlaceLink id="non-esiste" testID="vuoto" />
      </>
    )
  );
  expect(screen.getByText('Un posto')).toBeOnTheScreen();
  expect(screen.queryByRole('link')).toBeNull();
  expect(screen.queryByTestId('vuoto')).toBeNull();
});
