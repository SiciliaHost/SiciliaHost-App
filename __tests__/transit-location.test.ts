// La lettura della posizione: accende il GPS, arrotonda, e se tarda ripiega sull'ultima nota.
import * as Location from 'expo-location';

import { readPosition } from '@/features/transit/location';

jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 3, High: 4 },
  PermissionStatus: { UNDETERMINED: 'undetermined' },
  hasServicesEnabledAsync: jest.fn(async () => true),
  getCurrentPositionAsync: jest.fn(),
  getLastKnownPositionAsync: jest.fn(async () => null),
}));

const current = Location.getCurrentPositionAsync as jest.Mock;
const last = Location.getLastKnownPositionAsync as jest.Mock;
const fix = (latitude: number, longitude: number) => ({ coords: { latitude, longitude } });

it('chiede la precisione alta (GPS compreso) e arrotonda a circa dieci metri', async () => {
  current.mockResolvedValue(fix(38.115812, 13.361467));
  await expect(readPosition()).resolves.toEqual({ lat: 38.1158, lng: 13.3615 });
  expect(current).toHaveBeenCalledWith({ accuracy: Location.Accuracy.High, mayShowUserSettingsDialog: false });
});

it('se il GPS tarda usa l’ultima posizione recente, altrimenti lo dice', async () => {
  jest.useFakeTimers();
  try {
    current.mockReturnValue(new Promise(() => undefined));
    last.mockResolvedValueOnce(fix(38.12, 13.35));
    const known = readPosition();
    await jest.advanceTimersByTimeAsync(12_000);
    await expect(known).resolves.toEqual({ lat: 38.12, lng: 13.35 });
    const unknown = expect(readPosition()).rejects.toMatchObject({ reason: 'timeout' });
    await jest.advanceTimersByTimeAsync(12_000);
    await unknown;
  } finally {
    jest.useRealTimers();
  }
});
