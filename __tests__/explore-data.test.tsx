// Area A: caricamento, «Riprova» e risposte superate.
import { act, renderHook, waitFor } from '@testing-library/react-native';

import { getPropertyAvailability, getPropertyDetail, searchProperties } from '@/api';
import { useAvailability, useCatalogue, useHouse, useSearchResults } from '@/features/explore/data';
import { useLoad } from '@/features/explore/useLoad';

import { makeProperty } from './explore-fixtures';

jest.mock('@/api', () => ({
  searchProperties: jest.fn(),
  getPropertyDetail: jest.fn(),
  getPropertyAvailability: jest.fn(),
}));

const search = jest.mocked(searchProperties);
const detail = jest.mocked(getPropertyDetail);
const availability = jest.mocked(getPropertyAvailability);

beforeEach(() => jest.resetAllMocks());

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

describe('useLoad', () => {
  it('passa da caricamento a pronto', async () => {
    const pending = deferred<string>();
    const { result } = await renderHook(() => useLoad('a', () => pending.promise));
    expect(result.current.status).toBe('loading');
    await act(async () => pending.resolve('ok'));
    expect(result.current).toMatchObject({ status: 'ready', data: 'ok' });
  });

  it('dopo un errore «Riprova» ricarica', async () => {
    const loader = jest.fn().mockRejectedValueOnce(new Error('rete')).mockResolvedValueOnce('ok');
    const { result } = await renderHook(() => useLoad('a', loader));
    await waitFor(() => expect(result.current.status).toBe('error'));
    await act(async () => result.current.retry());
    await waitFor(() => expect(result.current).toMatchObject({ status: 'ready', data: 'ok' }));
    expect(loader).toHaveBeenCalledTimes(2);
  });

  it('quando la richiesta cambia, una risposta vecchia arrivata dopo non conta', async () => {
    const first = deferred<string>();
    const second = deferred<string>();
    const pending: Record<string, Promise<string>> = { a: first.promise, b: second.promise };
    const { result, rerender } = await renderHook((key: string) => useLoad(key, () => pending[key]), { initialProps: 'a' });
    await rerender('b');
    expect(result.current.status).toBe('loading');
    await act(async () => second.resolve('nuova'));
    await act(async () => first.resolve('vecchia'));
    expect(result.current).toMatchObject({ status: 'ready', data: 'nuova' });
  });

  it('i dati di prima non restano sotto una richiesta nuova', async () => {
    const never = new Promise<string>(() => undefined);
    const { result, rerender } = await renderHook((key: string) => useLoad(key, () => (key === 'a' ? Promise.resolve('uno') : never)), {
      initialProps: 'a',
    });
    await waitFor(() => expect(result.current.status).toBe('ready'));
    await rerender('b');
    expect(result.current.status).toBe('loading');
  });

  it('dopo lo smontaggio non aggiorna più nulla', async () => {
    const pending = deferred<string>();
    const error = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const { unmount } = await renderHook(() => useLoad('a', () => pending.promise));
    await unmount();
    await act(async () => pending.resolve('tardi'));
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });
});

describe('dati di Esplora', () => {
  it('la ricerca passa al backend zona, date e ospiti', async () => {
    search.mockResolvedValue([]);
    const query = { zone: 'Mondello', checkIn: '2026-12-10', checkOut: '2026-12-14', guests: 2 };
    const { result } = await renderHook(() => useSearchResults(query));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(search).toHaveBeenCalledTimes(1);
    expect(search).toHaveBeenCalledWith(query);
  });

  it('il catalogo è la ricerca senza filtri', async () => {
    search.mockResolvedValue([makeProperty()]);
    const { result } = await renderHook(() => useCatalogue());
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(search).toHaveBeenCalledWith({});
  });

  it('una casa che non esiste è «pronta» senza dati', async () => {
    detail.mockResolvedValue(null);
    const { result } = await renderHook(() => useHouse('boh'));
    await waitFor(() => expect(result.current).toMatchObject({ status: 'ready', data: null }));
    expect(detail).toHaveBeenCalledWith('boh');
  });

  it('la disponibilità ha il suo stato', async () => {
    availability.mockRejectedValue(new Error('giù'));
    const { result } = await renderHook(() => useAvailability('abc'));
    await waitFor(() => expect(result.current.status).toBe('error'));
  });
});
