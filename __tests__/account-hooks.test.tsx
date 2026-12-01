import { act, renderHook } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';

import { ApiError } from '@/api/errors';
import { useChat } from '@/features/account/useChat';
import { useNewConversation } from '@/features/account/useNewConversation';
import { usePolling } from '@/features/account/usePolling';
import { useRemote } from '@/features/account/useRemote';
import type { ChatMessage, ConversationView } from '@/site/messaging';

let mockFocused = true;
jest.mock('expo-router', () => {
  const { useEffect } = require('react');
  return {
    // Come useFocusEffect: l'effetto vive solo mentre la schermata è a fuoco.
    useFocusEffect: (effect: () => undefined | (() => void)) => {
      const focused = mockFocused;
      useEffect(() => (focused ? effect() : undefined), [effect, focused]);
    },
  };
});

const mockGetConversation = jest.fn();
const mockSend = jest.fn();
const mockStart = jest.fn();
jest.mock('@/api', () => ({
  getConversation: (...args: unknown[]) => mockGetConversation(...args),
  sendChatMessage: (...args: unknown[]) => mockSend(...args),
  startConversation: (...args: unknown[]) => mockStart(...args),
}));
jest.mock('@/api/firebase', () => ({ accountAuth: () => ({ currentUser: { getIdToken: async () => 't' } }) }));

let appStateListener: (state: AppStateStatus) => void = () => undefined;
const removeListener = jest.fn();

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  mockFocused = true;
  Object.defineProperty(AppState, 'currentState', { value: 'active', configurable: true, writable: true });
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    appStateListener = listener as (state: AppStateStatus) => void;
    return { remove: removeListener };
  });
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const advance = (ms: number) => act(async () => void (await jest.advanceTimersByTimeAsync(ms)));
const flush = () => advance(0);

describe('usePolling', () => {
  it('chiama subito e poi a ogni intervallo', async () => {
    const tick = jest.fn(async () => undefined);
    await renderHook(() => usePolling(tick, 8000));
    await flush();
    expect(tick).toHaveBeenCalledTimes(1);
    await advance(16_000);
    expect(tick).toHaveBeenCalledTimes(3);
  });

  it('non chiama se la schermata non è a fuoco, e si ferma quando lo perde', async () => {
    const tick = jest.fn(async () => undefined);
    mockFocused = false;
    const { rerender } = await renderHook(() => usePolling(tick, 8000));
    await advance(30_000);
    expect(tick).not.toHaveBeenCalled();
    mockFocused = true;
    await rerender(undefined);
    await flush();
    expect(tick).toHaveBeenCalledTimes(1);
    mockFocused = false;
    await rerender(undefined);
    await advance(30_000);
    expect(tick).toHaveBeenCalledTimes(1);
  });

  it('si ferma con l’app in secondo piano e riparte subito al ritorno', async () => {
    const tick = jest.fn(async () => undefined);
    await renderHook(() => usePolling(tick, 8000));
    await flush();
    await act(async () => appStateListener('background'));
    await advance(30_000);
    expect(tick).toHaveBeenCalledTimes(1);
    await act(async () => appStateListener('active'));
    await flush();
    expect(tick).toHaveBeenCalledTimes(2);
  });

  it('non sovrappone le chiamate lente', async () => {
    const tick = jest.fn(() => new Promise<void>(() => undefined));
    await renderHook(() => usePolling(tick, 8000));
    await advance(40_000);
    expect(tick).toHaveBeenCalledTimes(1);
  });

  it('disabilitato non fa niente; smontato toglie l’ascolto', async () => {
    const tick = jest.fn(async () => undefined);
    await renderHook(() => usePolling(tick, 8000, false));
    await advance(30_000);
    expect(tick).not.toHaveBeenCalled();
    const { unmount } = await renderHook(() => usePolling(tick, 8000));
    await unmount();
    expect(removeListener).toHaveBeenCalled();
  });

  it('con intervallo 0 chiama solo al focus', async () => {
    const tick = jest.fn(async () => undefined);
    await renderHook(() => usePolling(tick, 0));
    await advance(120_000);
    expect(tick).toHaveBeenCalledTimes(1);
  });
});

describe('useRemote', () => {
  it('carica, aggiorna ogni 30 s e tiene i dati se un aggiornamento fallisce', async () => {
    const load = jest.fn().mockResolvedValueOnce(['a']).mockRejectedValueOnce(new ApiError('network')).mockResolvedValue(['b']);
    const { result } = await renderHook(() => useRemote<string[]>(load, 'u1', 30_000));
    await flush();
    expect(result.current).toMatchObject({ data: ['a'], loading: false });
    await advance(30_000);
    expect(result.current.data).toEqual(['a']);
    await advance(30_000);
    expect(result.current.data).toEqual(['b']);
  });

  it('il primo errore si vede e «riprova» ricarica', async () => {
    const load = jest.fn().mockRejectedValueOnce(new ApiError('network')).mockResolvedValue('ok');
    const { result } = await renderHook(() => useRemote<string>(load, 'u1'));
    await flush();
    expect(result.current.error).toMatchObject({ key: 'network' });
    await act(async () => void (await result.current.reload()));
    expect(result.current).toMatchObject({ data: 'ok', error: undefined });
  });

  it('cambiando utente non mostra i dati di quello di prima', async () => {
    let user = 'u1';
    const load = jest.fn(async () => `dati di ${user}`);
    const { result, rerender } = await renderHook(() => useRemote<string>(load, user));
    await flush();
    load.mockImplementation(() => new Promise<string>(() => undefined));
    user = 'u2';
    await rerender(undefined);
    expect(result.current).toMatchObject({ data: undefined, loading: true });
  });

  it('senza chiave non chiama', async () => {
    const load = jest.fn(async () => 'x');
    const { result } = await renderHook(() => useRemote<string>(load, null, 30_000));
    await advance(60_000);
    expect(load).not.toHaveBeenCalled();
    expect(result.current.loading).toBe(false);
  });
});

const msg = (id: string, at: number, from: ChatMessage['from'] = 'host'): ChatMessage => ({ id, at, from, text: id, context: null });
const conversation = { id: 'c1' } as ConversationView;

describe('useChat', () => {
  it('carica tutto, poi ogni 8 s chiede solo i messaggi dopo l’ultimo confermato', async () => {
    mockGetConversation.mockResolvedValueOnce({ conversation, messages: [msg('m1', 10)] });
    mockGetConversation.mockResolvedValue({ conversation, messages: [] });
    const { result } = await renderHook(() => useChat('c1'));
    await flush();
    expect(mockGetConversation).toHaveBeenLastCalledWith('guest', 'c1', undefined);
    expect(result.current.state.status).toBe('ready');
    await advance(8000);
    expect(mockGetConversation).toHaveBeenLastCalledWith('guest', 'c1', 10);
    expect(mockGetConversation).toHaveBeenCalledTimes(2);
  });

  it('invio ottimista: in attesa subito, poi il messaggio del server', async () => {
    mockGetConversation.mockResolvedValue({ conversation, messages: [] });
    let confirm: (value: ChatMessage) => void = () => undefined;
    mockSend.mockReturnValue(new Promise<ChatMessage>((resolve) => (confirm = resolve)));
    const { result } = await renderHook(() => useChat('c1'));
    await flush();
    await act(async () => result.current.setDraft(' Ciao '));
    await act(async () => void result.current.send());
    expect(result.current.state.pending.map((p) => p.text)).toEqual(['Ciao']);
    expect(result.current.state.draft).toBe('');
    expect(mockSend).toHaveBeenCalledWith('guest', 'c1', ' Ciao ');
    await act(async () => confirm(msg('m5', 50, 'guest')));
    expect(result.current.state.pending).toEqual([]);
    expect(result.current.state.messages.map((m) => m.id)).toEqual(['m5']);
    expect(mockGetConversation).toHaveBeenLastCalledWith('guest', 'c1', 50);
  });

  it('invio rifiutato: il testo torna nel campo con la chiave d’errore', async () => {
    mockGetConversation.mockResolvedValue({ conversation, messages: [] });
    mockSend.mockRejectedValue(new ApiError('rate-limited'));
    const { result } = await renderHook(() => useChat('c1'));
    await flush();
    await act(async () => result.current.setDraft('Ciao'));
    await act(async () => void (await result.current.send()));
    expect(result.current.state).toMatchObject({ draft: 'Ciao', sendError: 'rate', pending: [] });
  });

  it('un messaggio vuoto non parte', async () => {
    mockGetConversation.mockResolvedValue({ conversation, messages: [] });
    const { result } = await renderHook(() => useChat('c1'));
    await flush();
    await act(async () => result.current.setDraft('   '));
    await act(async () => void (await result.current.send()));
    expect(mockSend).not.toHaveBeenCalled();
    expect(result.current.state.sendError).toBe('empty');
  });

  it('errore al primo carico, poi «riprova»', async () => {
    mockGetConversation.mockRejectedValueOnce(new ApiError('network'));
    mockGetConversation.mockResolvedValue({ conversation, messages: [msg('m1', 1)] });
    const { result } = await renderHook(() => useChat('c1'));
    await flush();
    expect(result.current.state.status).toBe('error');
    await act(async () => void (await result.current.retry()));
    expect(result.current.state.status).toBe('ready');
  });

  it('senza id (utente non verificato) non chiama', async () => {
    await renderHook(() => useChat(null));
    await advance(30_000);
    expect(mockGetConversation).not.toHaveBeenCalled();
  });
});

describe('useNewConversation', () => {
  it('manda il primo messaggio e restituisce la conversazione', async () => {
    mockStart.mockResolvedValue('c7');
    const { result } = await renderHook(() => useNewConversation({ propertyId: 'casa' }, 'it', 'Ada'));
    await act(async () => result.current.setText('Ciao'));
    let id: string | null = null;
    await act(async () => void (id = await result.current.submit()));
    expect(id).toBe('c7');
    expect(mockStart).toHaveBeenCalledWith({ propertyId: 'casa', text: 'Ciao', language: 'it', guestName: 'Ada' });
  });

  it('errore tradotto in chiave, e il testo resta', async () => {
    mockStart.mockRejectedValue(new ApiError('own-property'));
    const { result } = await renderHook(() => useNewConversation({ propertyId: 'casa' }, 'it', null));
    await act(async () => result.current.setText('Ciao'));
    await act(async () => void (await result.current.submit()));
    expect(result.current).toMatchObject({ error: 'ownProperty', text: 'Ciao', sending: false });
  });

  it('due tocchi, un invio solo', async () => {
    mockStart.mockReturnValue(new Promise(() => undefined));
    const { result } = await renderHook(() => useNewConversation({ propertyId: 'casa' }, 'it', null));
    await act(async () => result.current.setText('Ciao'));
    await act(async () => {
      void result.current.submit();
      void result.current.submit();
    });
    expect(mockStart).toHaveBeenCalledTimes(1);
  });
});
