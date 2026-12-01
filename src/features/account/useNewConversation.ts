// Primo messaggio all'host di una casa. Se la conversazione esiste già il server la riprende.
import { useCallback, useRef, useState } from 'react';

import { startConversation } from '@/api';
import type { AppLanguage } from '@/site/firebaseTypes';
import { draftError, type DraftError } from '@/site/messaging';

import { startErrorKey, startInput, type NewConversationParams, type StartError } from './chat';
import { withVerifiedToken } from './verifiedToken';

export function useNewConversation(params: NewConversationParams | null, language: AppLanguage, guestName: string | null) {
  const [text, setTextState] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<StartError | DraftError | null>(null);
  const busy = useRef(false);

  const setText = useCallback((value: string) => {
    setTextState(value);
    setError(null);
  }, []);

  /** Restituisce l'id della conversazione, o null se non è partito niente. */
  async function submit(): Promise<string | null> {
    if (!params || busy.current) return null;
    const problem = draftError(text);
    if (problem) {
      setError(problem);
      return null;
    }
    busy.current = true;
    setSending(true);
    setError(null);
    try {
      return await withVerifiedToken(() => startConversation(startInput(params, text, language, guestName)));
    } catch (caught) {
      setError(startErrorKey(caught));
      return null;
    } finally {
      busy.current = false;
      setSending(false);
    }
  }

  return { text, setText, sending, error, submit };
}
