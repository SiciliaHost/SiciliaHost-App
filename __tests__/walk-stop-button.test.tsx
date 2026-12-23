// Dalla fermata più vicina: «Portami alla fermata» parte verso la fermata e tiene la meta del viaggio.
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';

import { nearestStop, usableOptions, shownOptions } from '@/features/transit/logic';
import { NearestStopCard } from '@/features/transit/components/NearestStopCard';
import { walkController } from '@/features/walk/runtime/instance';
import { StartWalkButton } from '@/features/walk/screen/StartWalkButton';
import { I18nProvider } from '@/i18n';

import { DESTINATION, NOW, parsedResponse } from './transit-fixtures';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@/features/walk/runtime/instance', () => ({ walkController: { start: jest.fn(async () => ({ ok: true })), getSnapshot: jest.fn(() => ({ status: 'idle' })) } }));

it('parte verso la fermata con la meta di partenza, e apre /cammina', async () => {
  const nearest = nearestStop(shownOptions(usableOptions(parsedResponse(), NOW), NOW))!;
  const origin = { kind: 'gps' as const, point: { lat: 38.1155, lng: 13.3612 } };
  await render(
    <I18nProvider deviceTags={['it']}>
      <NearestStopCard nearest={nearest} origin={origin} originLabel="Tu" attribution="AMAT" destination={DESTINATION} />
    </I18nProvider>
  );
  expect(walkController.start).not.toHaveBeenCalled();
  await act(async () => fireEvent.press(screen.getByTestId('transit-walk')));
  const { stop } = nearest.option;
  expect(walkController.start).toHaveBeenCalledWith(
    {
      kind: 'transit-stop',
      language: 'it',
      destination: DESTINATION,
      stops: [{ id: `fermata:${stop.id}`, name: stop.name, lat: stop.lat, lng: stop.lng }],
    },
    { noticeAccepted: false }
  );
  expect(mockPush).toHaveBeenCalledWith('/cammina');
});

it('con una guida in corso chiede prima di chiuderla', async () => {
  jest.mocked(walkController.start).mockClear();
  jest.mocked(walkController.getSnapshot).mockReturnValue({ status: 'walking' } as ReturnType<typeof walkController.getSnapshot>);
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  await render(
    <I18nProvider deviceTags={['it']}>
      <StartWalkButton kind="place" stops={[{ id: 'x', name: 'X', lat: 38.1, lng: 13.3 }]} label="Portami lì" />
    </I18nProvider>
  );
  await act(async () => fireEvent.press(screen.getByTestId('walk-start')));
  expect(walkController.start).not.toHaveBeenCalled();
  const [keep, replace] = alert.mock.calls[0][2]!;
  expect(keep.style).toBe('cancel');
  await act(async () => replace.onPress?.());
  expect(walkController.start).toHaveBeenCalledTimes(1);
});
