// Ripete `tick` solo mentre la schermata è a fuoco e l'app è in primo piano: subito, poi ogni
// `intervalMs` (0 = solo al focus e al ritorno). Le chiamate non si sovrappongono.
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';

export function usePolling(tick: () => unknown, intervalMs: number, enabled = true, key = ''): void {
  const tickRef = useRef(tick);
  useEffect(() => {
    tickRef.current = tick;
  });

  useFocusEffect(
    // `key` fa ripartire subito il giro quando cambia ciò che si legge (utente, conversazione).
    useCallback(() => {
      void key;
      if (!enabled) return undefined;
      let timer: ReturnType<typeof setInterval> | undefined;
      let running = false;
      let active = false;
      const run = () => {
        if (running) return;
        running = true;
        void Promise.resolve()
          .then(() => tickRef.current())
          .catch(() => undefined)
          .finally(() => {
            running = false;
          });
      };
      const start = () => {
        if (active) return;
        active = true;
        run();
        if (intervalMs > 0) timer = setInterval(run, intervalMs);
      };
      const stop = () => {
        active = false;
        clearInterval(timer);
      };
      if (AppState.currentState !== 'background' && AppState.currentState !== 'inactive') start();
      const subscription = AppState.addEventListener('change', (state) => (state === 'active' ? start() : stop()));
      return () => {
        stop();
        subscription.remove();
      };
    }, [enabled, intervalMs, key])
  );
}
