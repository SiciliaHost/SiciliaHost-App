// Le chiamate vere dietro runDeleteAccount (deleteAccount.ts).
import { EmailAuthProvider, reauthenticateWithCredential, type User } from 'firebase/auth';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { deleteMyAccount } from '@/api';
import { config } from '@/config';

import { revokeAppleAuthorizationCode } from './appleRevoke';
import type { DeleteDeps } from './deleteAccount';
import { appleAuthorization, appleCredential, googleCredential } from './providers';

export function createDeleteDeps(user: User, signOut: () => Promise<void>): DeleteDeps {
  return {
    reauthPassword: async (password) => {
      await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email ?? '', password));
    },
    reauthGoogle: async () => {
      await reauthenticateWithCredential(user, await googleCredential());
    },
    reauthApple: async () => {
      const authorization = await appleAuthorization();
      await reauthenticateWithCredential(user, appleCredential(authorization));
      return { authorizationCode: authorization.authorizationCode };
    },
    freshIdToken: () => user.getIdToken(true),
    revokeApple: (authorizationCode, idToken) =>
      revokeAppleAuthorizationCode({
        apiKey: config.firebase.apiKey,
        idToken,
        authorizationCode,
        bundleId: Platform.OS === 'ios' ? Constants.expoConfig?.ios?.bundleIdentifier : undefined,
      }),
    deleteAccount: deleteMyAccount,
    signOut,
  };
}
