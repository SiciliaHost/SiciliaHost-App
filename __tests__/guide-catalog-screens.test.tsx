// Le schede con i dati veri: ogni luogo fuori città e ogni piatto si disegnano, con la loro galleria.
import 'react-native-gesture-handler/jestSetup';

import { render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { OUTSIDE_PLACES, PlaceDetailScreen } from '@/features/guide/catalog';
import { DISHES } from '@/features/guide/worlds/cibo/data';
import { DISH_MEDIA } from '@/features/guide/worlds/cibo/dishMedia';
import { DishScreen } from '@/features/guide/worlds/cibo/DishScreen';
import { I18nProvider } from '@/i18n';

jest.setTimeout(30000);
jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), useFonts: () => [true, null] }));
jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default);
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true }),
  useLocalSearchParams: () => ({}),
}));

const wrap = (ui: ReactNode) => <I18nProvider deviceTags={['it']}>{ui}</I18nProvider>;
const NOON = new Date('2026-12-01T11:00:00Z');

it.each(OUTSIDE_PLACES.map((p) => p.id))('scheda «%s» con la galleria', async (id) => {
  await render(wrap(<PlaceDetailScreen id={id} now={NOON} />));
  expect(screen.getByTestId('place-gallery')).toBeTruthy();
});

it.each(DISHES.map((d) => d.id))('piatto «%s» con testo, fonte e le foto che ci sono', async (id) => {
  await render(wrap(<DishScreen id={id} />));
  expect(screen.getByTestId('dish-media-source')).toBeTruthy();
  expect(screen.queryByTestId('dish-gallery') !== null).toBe(DISH_MEDIA[id].photos.length > 0);
});
