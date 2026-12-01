// Accesso con Google e Apple, nativi. I pulsanti compaiono solo se authProviders() di @/config lo
// dice. I moduli nativi si caricano qui dentro (require), solo quando servono davvero.
/* eslint-disable @typescript-eslint/no-require-imports -- i moduli nativi si caricano solo quando servono (jest e le build senza id non li hanno) */
import { GoogleAuthProvider, OAuthProvider, signInWithCredential, updateProfile } from 'firebase/auth';
import { Platform } from 'react-native';

import type { AppLanguage } from '@/api';
import { accountAuth } from '@/api/firebase';
import { config } from '@/config';

export interface AppleAuthorization {
  identityToken: string;
  /** Il nonce in chiaro: ad Apple va la sua impronta SHA-256, a Firebase questo. */
  rawNonce: string;
  /** Serve a revocare il consenso quando si elimina l'account. Vale una volta sola. */
  authorizationCode: string | null;
  /** Apple lo dà solo al primissimo accesso. */
  fullName: string | null;
}

export async function appleAuthorization(): Promise<AppleAuthorization> {
  const Apple = require('expo-apple-authentication') as typeof import('expo-apple-authentication');
  const Crypto = require('expo-crypto') as typeof import('expo-crypto');
  const rawNonce = Array.from(Crypto.getRandomBytes(32), (byte) => byte.toString(16).padStart(2, '0')).join('');
  const nonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);
  const result = await Apple.signInAsync({
    requestedScopes: [Apple.AppleAuthenticationScope.FULL_NAME, Apple.AppleAuthenticationScope.EMAIL],
    nonce,
  });
  if (!result.identityToken) throw new Error('Apple non ha restituito un identity token');
  const fullName = [result.fullName?.givenName, result.fullName?.familyName].filter(Boolean).join(' ');
  return { identityToken: result.identityToken, rawNonce, authorizationCode: result.authorizationCode, fullName: fullName || null };
}

export const appleCredential = ({ identityToken, rawNonce }: AppleAuthorization) =>
  new OAuthProvider('apple.com').credential({ idToken: identityToken, rawNonce });

function googleSignin() {
  const { GoogleSignin } = require('@react-native-google-signin/google-signin') as typeof import('@react-native-google-signin/google-signin');
  GoogleSignin.configure({
    webClientId: config.auth.googleWebClientId,
    ...(config.auth.googleIosClientId ? { iosClientId: config.auth.googleIosClientId } : {}),
  });
  return GoogleSignin;
}

export async function googleCredential() {
  const GoogleSignin = googleSignin();
  if (Platform.OS === 'android') await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const result = await GoogleSignin.signIn();
  // Chiudere il foglio non è un errore: si riconosce come gli annullamenti di Apple.
  if (result.type === 'cancelled') throw Object.assign(new Error('Accesso annullato'), { code: 'SIGN_IN_CANCELLED' });
  if (!result.data.idToken) throw new Error('Google non ha restituito un id token');
  return GoogleAuthProvider.credential(result.data.idToken);
}

/** Dopo l'uscita: al prossimo «Continua con Google» si può scegliere un altro account. */
export async function signOutGoogle(): Promise<void> {
  if (!config.auth.googleWebClientId) return;
  try {
    await googleSignin().signOut();
  } catch {
    // Se Google non c'è o non risponde, l'uscita dall'app è comunque fatta.
  }
}

function authIn(language: AppLanguage) {
  const auth = accountAuth();
  auth.languageCode = language;
  return auth;
}

export async function signInWithGoogle(language: AppLanguage): Promise<void> {
  const credential = await googleCredential();
  await signInWithCredential(authIn(language), credential);
}

export async function signInWithApple(language: AppLanguage): Promise<void> {
  const authorization = await appleAuthorization();
  const { user } = await signInWithCredential(authIn(language), appleCredential(authorization));
  if (!user.displayName && authorization.fullName) {
    await updateProfile(user, { displayName: authorization.fullName }).catch(() => undefined);
  }
}
