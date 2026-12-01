// L'invio della richiesta, una volta sola: un doppio tocco non deve creare due prenotazioni.
import { useCallback, useEffect, useRef, useState } from 'react';

import { createDirectBooking } from '@/api';
import type { CreateBookingInput, CreateBookingResult } from '@/site/firebaseTypes';

import { submitProblem, type SubmitProblem } from '../logic/submit';

/** `mounted` è false se l'ospite ha lasciato la schermata mentre l'invio era in volo. */
export function useSubmitBooking(onDone: (result: CreateBookingResult, mounted: boolean) => void) {
  const [submitting, setSubmitting] = useState(false);
  const [problem, setProblem] = useState<SubmitProblem | null>(null);
  const busy = useRef(false);
  const mounted = useRef(true);
  const done = useRef(onDone);

  useEffect(() => {
    done.current = onDone;
  });

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const submit = useCallback(async (input: CreateBookingInput) => {
    if (busy.current) return;
    busy.current = true;
    setSubmitting(true);
    setProblem(null);
    let result: CreateBookingResult;
    try {
      result = await createDirectBooking(input);
    } catch (error) {
      busy.current = false;
      if (mounted.current) {
        setProblem(submitProblem(error));
        setSubmitting(false);
      }
      return;
    }
    // Riuscito: il pulsante resta spento finché si cambia schermata. Fuori dal try: un errore
    // qui non deve far sembrare fallito un invio che è andato.
    try {
      done.current(result, mounted.current);
    } catch (error) {
      // La prenotazione esiste: il pulsante resta spento (niente doppio invio), ma si dice cosa è
      // successo invece di lasciare la schermata muta.
      if (mounted.current) setProblem({ ...submitProblem(error), maybeSent: true });
    }
  }, []);

  const clearProblem = useCallback(() => setProblem(null), []);

  return { submitting, problem, submit, clearProblem };
}
