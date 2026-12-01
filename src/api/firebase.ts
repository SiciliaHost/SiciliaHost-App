// Firebase JS SDK, come il sito (site/src/lib/firebase.ts), con la sessione salvata su
// AsyncStorage. Due app: quella di default per l'account e «guest-hub» per il Guest Hub aperto
// con un codice, che così non sostituisce mai la sessione dell'account.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, getReactNativePersistence, initializeAuth, type Auth } from 'firebase/auth';
import { getFunctions, type Functions } from 'firebase/functions';

import { config } from '@/config';

export const DEFAULT_APP_NAME = '[DEFAULT]';
export const GUEST_HUB_APP_NAME = 'guest-hub';

export function firebaseApp(name: string = DEFAULT_APP_NAME): FirebaseApp {
  if (!config.firebase.projectId) throw new Error('Configurazione Firebase mancante in app.config.ts');
  return getApps().find((app) => app.name === name) ?? initializeApp(config.firebase, name);
}

const auths = new Map<string, Auth>();

function authFor(name: string): Auth {
  const existing = auths.get(name);
  if (existing) return existing;
  const app = firebaseApp(name);
  let auth: Auth;
  try {
    // initializeAuth va chiamata PRIMA di qualunque getAuth, altrimenti la sessione resta solo
    // in memoria.
    auth = initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
  } catch (error) {
    // Solo con il ricaricamento a caldo di sviluppo: l'istanza esiste già.
    if ((error as { code?: string }).code !== 'auth/already-initialized') throw error;
    auth = getAuth(app);
  }
  auths.set(name, auth);
  return auth;
}

/** La sessione dell'account del viaggiatore. */
export const accountAuth = (): Auth => authFor(DEFAULT_APP_NAME);
/** La sessione anonima del Guest Hub aperto con un codice. */
export const guestHubAuth = (): Auth => authFor(GUEST_HUB_APP_NAME);

export function functionsClient(appName: string = DEFAULT_APP_NAME): Functions {
  // L'Auth della stessa app va inizializzata prima: è da lì che la callable prende il token.
  authFor(appName);
  return getFunctions(firebaseApp(appName));
}
