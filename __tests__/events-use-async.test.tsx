import { act, renderHook, waitFor } from '@testing-library/react-native';

import { useAsync } from '@/features/events/useAsync';

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

describe('useAsync', () => {
  it('va da caricamento a dati', async () => {
    const { result } = await renderHook(() => useAsync(() => Promise.resolve('dati'), 'k'));
    await waitFor(() => expect(result.current.state).toEqual({ status: 'ready', data: 'dati' }));
  });

  it('«riprova» dopo un errore torna in caricamento e poi ai dati', async () => {
    const calls = [Promise.reject(new Error('no')), Promise.resolve('ok')];
    calls[0].catch(() => undefined);
    const load = jest.fn(() => calls.shift()!);
    const { result } = await renderHook(() => useAsync(load, 'k'));
    await waitFor(() => expect(result.current.state.status).toBe('error'));
    await act(async () => result.current.reload());
    await waitFor(() => expect(result.current.state).toEqual({ status: 'ready', data: 'ok' }));
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('il risultato di una chiave superata si ignora', async () => {
    const first = deferred<string>();
    const second = deferred<string>();
    const byKey: Record<string, Promise<string>> = { a: first.promise, b: second.promise };
    const { result, rerender } = await renderHook(({ id }: { id: string }) => useAsync(() => byKey[id], id), {
      initialProps: { id: 'a' },
    });
    await rerender({ id: 'b' });
    await act(async () => second.resolve('B'));
    await act(async () => first.resolve('A'));
    expect(result.current.state).toEqual({ status: 'ready', data: 'B' });
  });

  it('appena cambia la chiave i vecchi dati non si vedono', async () => {
    const never = new Promise<string>(() => undefined);
    const { result, rerender } = await renderHook(
      ({ id }: { id: string }) => useAsync(() => (id === 'a' ? Promise.resolve('A') : never), id),
      { initialProps: { id: 'a' } }
    );
    await waitFor(() => expect(result.current.state.status).toBe('ready'));
    await rerender({ id: 'b' });
    expect(result.current.state).toEqual({ status: 'loading' });
  });

  it('un aggiornamento fallito tiene i dati che c’erano e dice che è fallito', async () => {
    const load = jest.fn().mockResolvedValueOnce('uno').mockRejectedValueOnce(new Error('rete'));
    const { result } = await renderHook(() => useAsync<string>(load, 'k'));
    await waitFor(() => expect(result.current.state.status).toBe('ready'));
    await act(() => result.current.refresh());
    expect(result.current.state).toEqual({ status: 'ready', data: 'uno' });
    expect(result.current.refreshing).toBe(false);
    expect(result.current.refreshError).toBeInstanceOf(Error);
  });

  it('un aggiornamento riuscito sostituisce i dati', async () => {
    const load = jest.fn().mockResolvedValueOnce('uno').mockResolvedValueOnce('due');
    const { result } = await renderHook(() => useAsync<string>(load, 'k'));
    await waitFor(() => expect(result.current.state.status).toBe('ready'));
    await act(() => result.current.refresh());
    expect(result.current.state).toEqual({ status: 'ready', data: 'due' });
    expect(result.current.refreshError).toBeNull();
  });
});
