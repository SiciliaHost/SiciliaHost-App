// Il meteo per la home: carica una volta e si riallinea quando l'app torna in primo piano
// (la cache del client evita chiamate inutili). Non fallisce mai: «unavailable» = niente da mostrare.
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import type { Forecast } from './forecast';
import { weather } from './source';

export type WeatherState = { status: 'loading' } | { status: 'ready'; forecast: Forecast } | { status: 'unavailable' };

export function useWeather(): WeatherState {
  const [state, setState] = useState<WeatherState>({ status: 'loading' });

  useEffect(() => {
    let alive = true;
    const load = () => {
      weather.get().then(
        (forecast) => {
          if (alive) setState(forecast ? { status: 'ready', forecast } : { status: 'unavailable' });
        },
        () => {
          if (alive) setState({ status: 'unavailable' });
        }
      );
    };
    load();
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') load();
    });
    return () => {
      alive = false;
      subscription.remove();
    };
  }, []);

  return state;
}
