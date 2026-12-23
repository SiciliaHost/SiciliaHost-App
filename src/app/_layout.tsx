// I polyfill di Intl devono arrivare prima di tutto il resto.
import '@/i18n/polyfills';

import { useFonts } from 'expo-font';
import { Stack, useRootNavigationState, useRouter, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider } from '@/auth';
// La guida a piedi: il task in background va definito all'avvio, anche senza schermate montate.
import '@/features/walk/runtime/task';
import { WalkHost } from '@/features/walk/screen/WalkHost';
import { I18nProvider } from '@/i18n';
import { ciWantsFormats } from '@/linking/ciLaunch';
import { colors } from '@/theme';
import { fontAssets } from '@/theme/fontAssets';
import { ErrorState } from '@/ui/StateView';
import { Screen } from '@/ui/Screen';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

// Chi apre l'app da un link profondo ha comunque la home sotto, per il tasto «Indietro».
export const unstable_settings = { anchor: '(tabs)' };

function CiLaunchRoute() {
  const router = useRouter();
  const ready = !!useRootNavigationState()?.key;
  useEffect(() => {
    if (ready && ciWantsFormats()) router.replace('/dev/formati');
  }, [ready, router]);
  return null;
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  const ready = fontsLoaded || !!fontError;

  useEffect(() => {
    // Se un font non si carica l'app parte comunque, con quello di sistema.
    if (ready) SplashScreen.hideAsync().catch(() => undefined);
  }, [ready]);

  if (!ready) return null;

  return (
    <SafeAreaProvider>
      <I18nProvider>
        <AuthProvider>
          <StatusBar style="dark" />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.calce } }} />
          <CiLaunchRoute />
          <WalkHost />
        </AuthProvider>
      </I18nProvider>
    </SafeAreaProvider>
  );
}

// Errore imprevisto di una schermata: mai la traccia tecnica, sempre «Riprova».
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <SafeAreaProvider>
      <I18nProvider>
        <Screen>
          <ErrorState messageKey="app.core.errors.generic" onRetry={() => void retry()} />
        </Screen>
      </I18nProvider>
    </SafeAreaProvider>
  );
}
