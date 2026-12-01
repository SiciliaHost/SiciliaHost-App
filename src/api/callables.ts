// Il passaggio unico per le callable: SDK Firebase, niente campi undefined, errori tradotti.
import { httpsCallable } from 'firebase/functions';

import { toApiError } from './errors';
import { DEFAULT_APP_NAME, functionsClient } from './firebase';

export async function call<Response>(name: string, data?: object, appName: string = DEFAULT_APP_NAME): Promise<Response> {
  try {
    const callable = httpsCallable<unknown, Response>(functionsClient(appName), name);
    // L'SDK codifica i campi undefined come null e il server li prenderebbe per valori non validi.
    const payload = data && Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined));
    const result = await (payload === undefined ? callable() : callable(payload));
    return result.data;
  } catch (error) {
    throw toApiError(error);
  }
}
