// L'ora corrente che si aggiorna da sola, per tenere vivo il «tra X minuti». Il timer si
// ferma allo smontaggio; quando l'app torna in primo piano l'ora si rilegge subito.
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

export function useNow(intervalMs = 15_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setNow(Date.now());
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [intervalMs]);
  return now;
}
