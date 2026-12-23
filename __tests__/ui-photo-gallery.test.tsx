// La galleria comune: intestazioni HTTP, credito della foto corrente, segnaposto e nuovo tentativo.
// I gesti del visore (zoom) sono nativi: qui si controlla solo che il visore si monti con loro.
// Il primo import finge il loro modulo nativo: serve a ogni test che apre il visore.
import 'react-native-gesture-handler/jestSetup';

import { act, fireEvent, render, screen, within } from '@testing-library/react-native';

import { I18nProvider } from '@/i18n';
import { PhotoGallery, type GalleryPhoto } from '@/ui';
import { IMAGE_MAX_RETRIES, IMAGE_RETRY_MS } from '@/ui/photos/RetryImage';

jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), useFonts: () => [true, null] }));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

const headers = { 'User-Agent': 'prova' };
const photo = (n: number): GalleryPhoto => ({
  source: { uri: `https://example.org/${n}-piccola.jpg`, headers },
  fullSource: { uri: `https://example.org/${n}-grande.jpg`, headers },
  credit: { author: `Autore ${n}`, license: `Licenza ${n}`, licenseUrl: `https://example.org/licenza-${n}`, sourceUrl: `https://example.org/pagina-${n}` },
});

const ui = (photos: GalleryPhoto[], onOpenLink?: (url: string) => void) => (
  <I18nProvider deviceTags={['it']}>
    <PhotoGallery name="Teatro" photos={photos} onOpenLink={onOpenLink} />
  </I18nProvider>
);

const sources = () => screen.root!.queryAll((node) => node.type === 'Image').map((node) => node.props.source);

const swipe = async (testID: string, page: number) => {
  const list = screen.getByTestId(testID);
  const width = list.props.getItemLayout(null, 0).length;
  await fireEvent(list, 'momentumScrollEnd', { nativeEvent: { contentOffset: { x: width * page, y: 0 } } });
};

it('le foto partono con le loro intestazioni, nella striscia e (in grande) nel visore', async () => {
  await render(ui([photo(1), photo(2)]));
  expect(sources()[0]).toEqual(photo(1).source);
  await fireEvent.press(screen.getByRole('imagebutton', { name: 'Teatro, Apri la foto 1' }));
  const viewer = within(screen.getByTestId('photo-viewer'));
  expect(viewer.getByLabelText('Teatro, Foto 1 di 2').props.source).toEqual(photo(1).fullSource);
  await fireEvent.press(viewer.getByRole('button', { name: 'Chiudi' }));
  expect(screen.queryByTestId('photo-viewer')).toBeNull();
});

it('contatore e credito seguono la foto corrente, anche nel visore', async () => {
  const onOpenLink = jest.fn();
  await render(ui([photo(1), photo(2)], onOpenLink));
  expect(screen.getByText('1 / 2')).toBeOnTheScreen();
  expect(screen.getByText('Foto di Autore 1')).toBeOnTheScreen();
  await swipe('gallery', 1);
  expect(screen.getByText('2 / 2')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('link', { name: 'Licenza 2' }));
  await fireEvent.press(screen.getByRole('link', { name: 'Pagina della foto' }));
  expect(onOpenLink.mock.calls).toEqual([['https://example.org/licenza-2'], ['https://example.org/pagina-2']]);

  await fireEvent.press(screen.getByRole('imagebutton', { name: 'Teatro, Apri la foto 2' }));
  const viewer = () => within(screen.getByTestId('photo-viewer'));
  expect(viewer().getByText('Foto di Autore 2')).toBeOnTheScreen();
  await swipe('photo-viewer-list', 0);
  expect(viewer().getByText('Foto di Autore 1')).toBeOnTheScreen();
});

it('un indirizzo non https o mancante non è un link', async () => {
  const onOpenLink = jest.fn();
  await render(ui([{ ...photo(1), credit: { author: 'A', license: 'Public domain', licenseUrl: '', sourceUrl: 'http://example.org/x' } }], onOpenLink));
  expect(screen.getByText('Public domain')).toBeOnTheScreen();
  expect(screen.queryByRole('link')).toBeNull();
});

it('con una foto sola niente contatore', async () => {
  await render(ui([photo(1)]));
  expect(screen.queryByText('1 / 1')).toBeNull();
  await fireEvent.press(screen.getByRole('imagebutton', { name: 'Teatro, Apri la foto 1' }));
  expect(screen.queryByText('1 / 1')).toBeNull();
});

it('una foto che fallisce mostra il segnaposto e riprova, non all’infinito', async () => {
  jest.useFakeTimers();
  try {
    await render(ui([photo(1)]));
    const image = () => screen.root!.queryAll((node) => node.type === 'Image')[0];
    for (let i = 0; i < IMAGE_MAX_RETRIES; i += 1) {
      await fireEvent(image(), 'error');
      expect(screen.getByTestId('photo-placeholder')).toBeOnTheScreen();
      await act(async () => jest.advanceTimersByTime(IMAGE_RETRY_MS));
      expect(screen.queryByTestId('photo-placeholder')).toBeNull();
    }
    await fireEvent(image(), 'error');
    await act(async () => jest.advanceTimersByTime(IMAGE_RETRY_MS * 5));
    expect(screen.getByLabelText('Foto non disponibile: Teatro')).toBeOnTheScreen();
  } finally {
    jest.useRealTimers();
  }
});

it('nel visore un credito più alto non rimonta le foto', async () => {
  await render(ui([photo(1)]));
  await fireEvent.press(screen.getByRole('imagebutton', { name: 'Teatro, Apri la foto 1' }));
  const viewer = () => within(screen.getByTestId('photo-viewer'));
  await fireEvent(viewer().getByLabelText('Teatro, Foto 1 di 1'), 'error');
  await fireEvent(screen.getByTestId('photo-viewer-area'), 'layout', { nativeEvent: { layout: { height: 500 } } });
  expect(viewer().getByTestId('photo-placeholder')).toBeOnTheScreen();
});

it('senza onOpenLink il link lo apre il sistema', async () => {
  const { Linking } = jest.requireActual('react-native');
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
  await render(ui([photo(1)]));
  await fireEvent.press(screen.getByRole('link', { name: 'Licenza 1' }));
  expect(open).toHaveBeenCalledWith('https://example.org/licenza-1');
  open.mockRestore();
});

it('senza foto resta un riquadro con il nome', async () => {
  await render(ui([]));
  expect(screen.getByLabelText('Teatro')).toBeOnTheScreen();
  expect(screen.queryByTestId('gallery')).toBeNull();
});
