// `getReactNativePersistence` c'è nella build React Native di @firebase/auth (quella che Metro
// usa) ma non nei tipi che TypeScript sceglie per `firebase/auth`.
import type { Persistence, ReactNativeAsyncStorage } from 'firebase/auth';

declare module 'firebase/auth' {
  export function getReactNativePersistence(storage: ReactNativeAsyncStorage): Persistence;
}
