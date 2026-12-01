// `TransitButton` è leggero: non porta con sé il modulo della posizione (lo importano solo la
// schermata e l'adattatore). Qui `expo-location` esplode se qualcuno lo importa.
import { render, screen, fireEvent } from '@testing-library/react-native';

import { TransitButton } from '@/features/transit';
import { I18nProvider } from '@/i18n';

jest.mock('expo-location', () => {
  throw new Error('expo-location non deve essere importato da TransitButton');
});
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ ...jest.requireActual('expo-router'), useRouter: () => ({ push: mockPush }) }));

const destination = { name: 'Teatro Massimo', lat: 38.1203, lng: 13.3573 };

beforeEach(() => mockPush.mockClear());

it('apre /guida/partenze con nome e coordinate della meta', async () => {
  await render(
    <I18nProvider deviceTags={['it']}>
      <TransitButton destination={destination} />
    </I18nProvider>
  );
  expect(screen.getByLabelText('Bus e tram: prossime partenze')).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId('transit-button'));
  expect(mockPush).toHaveBeenCalledWith({ pathname: '/guida/partenze', params: { name: 'Teatro Massimo', lat: '38.1203', lng: '13.3573' } });
});

it('se si conosce la casa, la passa come partenza alternativa', async () => {
  await render(
    <I18nProvider deviceTags={['it']}>
      <TransitButton destination={destination} home={{ name: 'Casa Ballarò', lat: 38.1105, lng: 13.3589 }} label="Come arrivare in bus" />
    </I18nProvider>
  );
  expect(screen.getByLabelText('Come arrivare in bus')).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId('transit-button'));
  expect(mockPush).toHaveBeenCalledWith({
    pathname: '/guida/partenze',
    params: { name: 'Teatro Massimo', lat: '38.1203', lng: '13.3573', fromName: 'Casa Ballarò', fromLat: '38.1105', fromLng: '13.3589' },
  });
});
