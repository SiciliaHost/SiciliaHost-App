// useFeaturedEvents: carica una volta e sceglie il primo piano (backend finto).
import { renderHook, waitFor } from '@testing-library/react-native';

import { ApiError, listEvents } from '@/api';
import { useFeaturedEvents } from '@/features/events';

import { makeEvent } from './fixtures/events';

jest.mock('@/api', () => {
  const errors = jest.requireActual('@/api/errors');
  return { ...errors, listEvents: jest.fn() };
});

const events = jest.mocked(listEvents);
const NOW = Date.parse('2026-12-01T12:00:00+01:00');
const at = (iso: string) => Date.parse(iso);

const tonight = makeEvent({ id: 'stasera', title: { it: 'Concerto di stasera' }, startAt: at('2026-12-01T21:00:00+01:00'), endAt: at('2026-12-01T23:00:00+01:00') });
const tomorrow = makeEvent({ id: 'domani', title: { it: 'Teatro di domani' }, startAt: at('2026-12-02T20:30:00+01:00'), endAt: at('2026-12-02T22:30:00+01:00') });
const fair = makeEvent({ id: 'sagra', title: { it: 'Sagra del mare' }, startAt: at('2026-11-29T10:00:00+01:00'), endAt: at('2026-12-08T20:00:00+01:00') });

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Date, 'now').mockReturnValue(NOW);
});
afterEach(() => jest.restoreAllMocks());

describe('useFeaturedEvents', () => {
  it('carica una volta e restituisce gli eventi in primo piano', async () => {
    events.mockResolvedValue([tomorrow, fair, tonight]);
    const { result } = await renderHook(() => useFeaturedEvents());
    await waitFor(() => expect(result.current.status).toBe('ready'));
    // La sagra (29/11 → 8/12, nove giorni di calendario) è lunga: non c'è.
    expect(result.current.events.map((e) => e.id)).toEqual(['stasera', 'domani']);
    expect(events).toHaveBeenCalledTimes(1);
  });

  it('un errore si vede e «retry» riprova', async () => {
    events.mockRejectedValueOnce(new ApiError('network')).mockResolvedValueOnce([tonight]);
    const { result } = await renderHook(() => useFeaturedEvents());
    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.events).toEqual([]);
    result.current.retry();
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.events.map((e) => e.id)).toEqual(['stasera']);
  });
});
