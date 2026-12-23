// Le foto della Guida: Wikimedia risponde 403 a chi non si presenta (okhttp su Android).
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { catalogPlace } from '@/features/guide/catalog';
import { PHOTO_MAX_RETRIES, PHOTO_RETRY_MS, PlacePhotoView } from '@/features/guide/catalog/PlacePhoto';
import { I18nProvider } from '@/i18n';

jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), useFonts: () => [true, null] }));

const first = catalogPlace('palazzo-normanni')!.photo!;
const second = catalogPlace('fontana-pretoria')!.photo!;
const ui = (photo: typeof first) => (
  <I18nProvider deviceTags={['it']}>
    <PlacePhotoView photo={photo} name="Luogo" size="thumb" testID="photo" />
  </I18nProvider>
);

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

it('si presenta con il nome dell’app, senza dati personali', async () => {
  await render(ui(first));
  const { source } = screen.getByTestId('photo').props;
  const { uri, headers } = Array.isArray(source) ? source[0] : source;
  expect(uri).toBe(first.thumbUrl);
  expect(headers['User-Agent']).toMatch(/^SiciliaHost-App\/\S+ \(\+https:\/\/siciliahost\.com\)$/);
});

it('dopo un errore riprova da sola, ma non all’infinito', async () => {
  await render(ui(first));
  for (let i = 0; i < PHOTO_MAX_RETRIES; i += 1) {
    await fireEvent(screen.getByTestId('photo'), 'error');
    expect(screen.getByTestId('photo-placeholder')).toBeOnTheScreen();
    await act(async () => jest.advanceTimersByTime(PHOTO_RETRY_MS));
    expect(screen.getByTestId('photo')).toBeOnTheScreen();
  }
  await fireEvent(screen.getByTestId('photo'), 'error');
  await act(async () => jest.advanceTimersByTime(PHOTO_RETRY_MS * 5));
  expect(screen.getByTestId('photo-placeholder')).toBeOnTheScreen();
});

it('l’errore di una foto non nasconde quella dopo', async () => {
  const view = await render(ui(first));
  await fireEvent(screen.getByTestId('photo'), 'error');
  await view.rerender(ui(second));
  expect(screen.getByTestId('photo')).toBeOnTheScreen();
});
