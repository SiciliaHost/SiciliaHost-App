import { renderHook, waitFor } from '@testing-library/react-native';

import { getMyGuestHubData, GuestHubNotFoundError, loadGuestHub } from '@/api';
import { useGuestHub, useMyGuestHub } from '@/features/events/hub/useGuestHub';

import { makeHub } from './fixtures/events';

jest.mock('@/api', () => {
  class GuestHubNotFoundError extends Error {}
  return { GuestHubNotFoundError, loadGuestHub: jest.fn(), getMyGuestHubData: jest.fn() };
});

const load = jest.mocked(loadGuestHub);
const mine = jest.mocked(getMyGuestHubData);

beforeEach(() => {
  load.mockReset();
  mine.mockReset();
});

describe('useGuestHub (codice o link)', () => {
  it('legge l’hub con il codice ripulito dagli spazi', async () => {
    load.mockResolvedValue(makeHub());
    const { result } = await renderHook(() => useGuestHub(' CODICE-FINTO '));
    await waitFor(() => expect(result.current.state.status).toBe('ready'));
    expect(load).toHaveBeenCalledWith('CODICE-FINTO');
  });

  it('un codice vuoto è «non trovato» e non chiama il server', async () => {
    const { result } = await renderHook(() => useGuestHub('   '));
    await waitFor(() => expect(result.current.state.status).toBe('error'));
    expect(result.current.state).toMatchObject({ error: expect.any(GuestHubNotFoundError) });
    expect(load).not.toHaveBeenCalled();
  });
});

describe('useMyGuestHub (soggiorno del mio account)', () => {
  it('chiede il soggiorno per id', async () => {
    mine.mockResolvedValue(makeHub());
    const { result } = await renderHook(() => useMyGuestHub('prenotazione-1', 'utente-1'));
    await waitFor(() => expect(result.current.state.status).toBe('ready'));
    expect(mine).toHaveBeenCalledWith('prenotazione-1');
  });
});
