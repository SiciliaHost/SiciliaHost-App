// Una conversazione: carico completo, poi ogni POLL_MS solo i messaggi dopo l'ultimo confermato;
// invio ottimista. `conversationId` null = non si chiama niente. La rotta monta una chat per id
// (key), quindi lo stato non passa da una conversazione all'altra.
import { useCallback, useEffect, useReducer, useRef } from 'react';

import { getConversation, sendChatMessage } from '@/api';
import { draftError, lastAt, mergeMessages, POLL_MS, type ChatMessage } from '@/site/messaging';

import { chatReducer, initialChat, sendErrorKey } from './chat';
import { usePolling } from './usePolling';
import { withVerifiedToken } from './verifiedToken';

export function useChat(conversationId: string | null) {
  const [state, dispatch] = useReducer(chatReducer, initialChat);
  // I ref si aggiornano subito: la rilettura dopo un invio deve partire dal messaggio appena inviato.
  const messagesRef = useRef<ChatMessage[]>([]);
  const loadedRef = useRef(false);
  const draftRef = useRef('');
  const sentRef = useRef(0);

  useEffect(() => {
    draftRef.current = state.draft;
  }, [state.draft]);

  const refresh = useCallback(async () => {
    if (!conversationId) return;
    const full = !loadedRef.current;
    try {
      const data = await withVerifiedToken(() =>
        getConversation('guest', conversationId, full ? undefined : lastAt(messagesRef.current))
      );
      messagesRef.current = mergeMessages(messagesRef.current, data.messages);
      loadedRef.current = true;
      dispatch({ type: full ? 'loaded' : 'received', conversation: data.conversation, messages: data.messages });
    } catch (error) {
      dispatch({ type: 'loadFailed', error });
    }
  }, [conversationId]);

  usePolling(refresh, POLL_MS, conversationId !== null, conversationId ?? '');

  const retry = useCallback(() => {
    dispatch({ type: 'retry' });
    return refresh();
  }, [refresh]);

  const setDraft = useCallback((text: string) => {
    draftRef.current = text;
    dispatch({ type: 'draft', text });
  }, []);

  const send = useCallback(async () => {
    if (!conversationId) return;
    const raw = draftRef.current;
    const problem = draftError(raw);
    if (problem) {
      dispatch({ type: 'invalid', problem });
      return;
    }
    const key = `pending-${sentRef.current++}`;
    draftRef.current = '';
    dispatch({ type: 'queued', item: { key, raw, text: raw.trim(), at: Date.now() } });
    try {
      const message = await withVerifiedToken(() => sendChatMessage('guest', conversationId, raw));
      messagesRef.current = mergeMessages(messagesRef.current, [message]);
      dispatch({ type: 'sent', key, message });
      void refresh();
    } catch (error) {
      dispatch({ type: 'failed', key, errorKey: sendErrorKey(error) });
    }
  }, [conversationId, refresh]);

  return { state, setDraft, send, retry };
}
