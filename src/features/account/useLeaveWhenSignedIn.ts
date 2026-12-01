// Con l'accesso fatto e l'email verificata, accedi/registrati hanno finito: si torna dov'eri,
// o al Profilo. Solo la schermata a fuoco si muove.
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback } from 'react';

import { useAuth } from '@/auth';

export function useLeaveWhenSignedIn(): { leaving: boolean } {
  const { user, emailVerified } = useAuth();
  const router = useRouter();
  const done = !!user && emailVerified;
  useFocusEffect(
    useCallback(() => {
      if (!done) return;
      if (router.canGoBack()) router.back();
      else router.replace('/profilo');
    }, [done, router])
  );
  return { leaving: done };
}
