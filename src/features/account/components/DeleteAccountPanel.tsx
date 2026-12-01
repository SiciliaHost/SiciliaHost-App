// «Elimina account»: conferma esplicita nella stessa schermata (niente finestre), riautenticazione
// del provider con cui si è entrati e, per Apple, revoca del consenso (specifica §9-bis).
import { useRouter } from 'expo-router';
import type { User } from 'firebase/auth';
import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { useAuth } from '@/auth';
import { authProviders } from '@/config';
import { spacing } from '@/theme';
import { AppText, Button, Input } from '@/ui';

import { reauthMethod, runDeleteAccount } from '../deleteAccount';
import { createDeleteDeps } from '../deleteAccountDeps';
import { signOutGoogle } from '../providers';
import { useText } from '../useText';
import { Notice } from './parts';

export function DeleteAccountPanel({ user, onDeleted }: { user: User; onDeleted: () => void }) {
  const { signOut } = useAuth();
  const router = useRouter();
  const t = useText();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const method = reauthMethod(
    user.providerData.map((provider) => provider.providerId),
    authProviders(Platform.OS)
  );
  const needsPassword = method === 'password';

  function close() {
    setOpen(false);
    setPassword('');
    setError(null);
  }

  async function confirm() {
    if (busy) return;
    if (needsPassword && password === '') {
      setError(t('app.account.delete.passwordRequired'));
      return;
    }
    setBusy(true);
    setError(null);
    const result = await runDeleteAccount(
      method,
      password,
      createDeleteDeps(user, async () => {
        await signOut();
        await signOutGoogle();
      })
    );
    setBusy(false);
    if (result.status === 'deleted') onDeleted();
    else if (result.status === 'error') setError(t(result.messageKey));
  }

  return (
    <View style={styles.box}>
      <AppText variant="headline" accessibilityRole="header">
        {t('profile.deleteTitle')}
      </AppText>
      <AppText color="ombra70">{t('profile.deleteBody')}</AppText>
      {open ? (
        <View style={styles.box}>
          {needsPassword ? (
            <Input
              label={t('profile.deletePasswordLabel')}
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                setError(null);
              }}
              secureTextEntry
              autoCapitalize="none"
              autoComplete="current-password"
              textContentType="password"
            />
          ) : method === 'apple' ? (
            <AppText color="ombra70">{t('app.account.delete.confirmApple')}</AppText>
          ) : method === 'google' ? (
            <AppText color="ombra70">{t('profile.deleteGoogleReauth')}</AppText>
          ) : null}
          <Notice text={error} />
          {method !== 'unavailable' ? (
            <Button label={t('profile.deleteConfirm')} onPress={() => void confirm()} loading={busy} />
          ) : (
            // Per esempio un account solo Apple su Android: la richiesta passa dall'assistenza.
            <Button label={t('app.core.routes.support')} onPress={() => router.push('/assistenza')} />
          )}
          <Button variant="secondary" label={t('profile.deleteCancel')} onPress={close} disabled={busy} />
        </View>
      ) : (
        <Button
          variant="secondary"
          label={t('profile.deleteOpen')}
          onPress={() => {
            setOpen(true);
            // Dall'esterno si capisce subito se qui non si può confermare l'accesso.
            if (method === 'unavailable') setError(t('app.account.delete.unavailable'));
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({ box: { gap: spacing.md } });
