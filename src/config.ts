// Valori pubblici di configurazione, letti da `extra` di app.config.ts, e interruttori di accesso.
import Constants from 'expo-constants';

export interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
}

export interface AuthIds {
  googleWebClientId: string;
  googleIosClientId: string;
  appleSignIn: boolean;
}

export interface AppExtra {
  firebase: FirebaseWebConfig;
  functionsBaseUrl: string;
  auth: AuthIds;
}

const extra = (Constants.expoConfig?.extra ?? {}) as Partial<AppExtra>;

export const config: AppExtra = {
  firebase: extra.firebase ?? { apiKey: '', authDomain: '', projectId: '', storageBucket: '' },
  functionsBaseUrl: extra.functionsBaseUrl ?? '',
  auth: extra.auth ?? { googleWebClientId: '', googleIosClientId: '', appleSignIn: false },
};

export interface AuthProviders {
  google: boolean;
  apple: boolean;
}

// Un pulsante che non funziona è un rifiuto App Review (2.1): si mostra solo ciò che è configurato.
// Su iOS Google compare solo se compare anche Apple (linea guida 4.8). Apple solo su iOS.
export function authProviders(os: string, ids: AuthIds = config.auth): AuthProviders {
  const apple = os === 'ios' && ids.appleSignIn;
  const google =
    os === 'ios'
      ? apple && !!ids.googleIosClientId && !!ids.googleWebClientId
      : os === 'android' && !!ids.googleWebClientId;
  return { google, apple };
}
