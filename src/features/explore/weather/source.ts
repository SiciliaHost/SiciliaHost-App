// L'unico client del meteo dell'app (la cache vive qui, in memoria). In jest è finto da
// jest.setup.ts: nessun test deve chiamare api.met.no.
import Constants from 'expo-constants';

import { createWeatherClient } from './client';

const version = Constants.expoConfig?.version ?? '1.0.0';

export const weather = createWeatherClient({
  fetch: (url, init) => fetch(url, init),
  // MET Norway lo chiede: chi siamo e dove trovarci. Il valore non contiene dati degli ospiti.
  userAgent: `SiciliaHost-App/${version} (+https://siciliahost.com)`,
});
