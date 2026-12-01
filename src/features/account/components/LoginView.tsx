// «Accedi», con il recupero della password nella stessa schermata (come sul sito).
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';

import { useAuth } from '@/auth';
import { useLanguage } from '@/i18n';
import { authErrorKey } from '@/site/authErrors';
import { spacing } from '@/theme';
import { AppText, Button, Header, Input, LoadingState, Screen } from '@/ui';

import { login, requestPasswordReset } from '../authActions';
import { canSubmitLogin, resetOutcome } from '../authForm';
import { useLeaveWhenSignedIn } from '../useLeaveWhenSignedIn';
import { useText } from '../useText';
import { Notice } from './parts';
import { ProviderButtons } from './ProviderButtons';
import { VerifyEmailNotice } from './VerifyEmailNotice';

function EmailField(props: { value: string; onChangeText: (value: string) => void; returnKeyType: 'next' | 'send'; onSubmitEditing: () => void }) {
  const t = useText();
  return (
    <Input
      label={t('auth.emailLabel')}
      keyboardType="email-address"
      autoCapitalize="none"
      autoCorrect={false}
      autoComplete="email"
      textContentType="username"
      {...props}
    />
  );
}

export function LoginView({ testID }: { testID: string }) {
  const router = useRouter();
  const t = useText();
  const { language } = useLanguage();
  const { user } = useAuth();
  const { leaving } = useLeaveWhenSignedIn();
  const [mode, setMode] = useState<'login' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);
  const passwordRef = useRef<{ focus(): void } | null>(null);

  const switchMode = useCallback((next: 'login' | 'reset') => {
    setMode(next);
    setError(null);
    setResetSent(false);
  }, []);

  const resetting = mode === 'reset' && !user;

  // Indietro di Android: dal recupero torna all'accesso.
  useFocusEffect(
    useCallback(() => {
      if (!resetting) return undefined;
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        switchMode('login');
        return true;
      });
      return () => subscription.remove();
    }, [resetting, switchMode])
  );

  async function submitLogin() {
    if (busy || !canSubmitLogin(email, password)) return;
    setBusy(true);
    setError(null);
    try {
      await login(email, password, language);
    } catch (caught) {
      setError(t(`auth.errors.${authErrorKey(caught)}`));
    } finally {
      setBusy(false);
    }
  }

  async function submitReset() {
    if (busy || email.trim() === '') return;
    setBusy(true);
    setError(null);
    setResetSent(false);
    try {
      await requestPasswordReset(email, language);
      setResetSent(true);
    } catch (caught) {
      const outcome = resetOutcome(caught);
      if (outcome.sent) setResetSent(true);
      else setError(t(`auth.errors.${outcome.errorKey}`));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen
      testID={testID}
      scroll
      header={
        <Header
          title={t(resetting ? 'auth.resetTitle' : 'auth.loginTitle')}
          onBack={resetting ? () => switchMode('login') : undefined}
        />
      }
    >
      {leaving ? (
        <LoadingState rows={1} />
      ) : user ? (
        <VerifyEmailNotice offerOtherAccount />
      ) : resetting ? (
        <View style={styles.form}>
          <EmailField value={email} onChangeText={setEmail} returnKeyType="send" onSubmitEditing={() => void submitReset()} />
          <Notice text={error} />
          {resetSent ? <Notice tone="info" text={t('auth.resetSent')} /> : null}
          <Button label={t('auth.resetSubmit')} onPress={() => void submitReset()} loading={busy} disabled={email.trim() === ''} />
          <Button variant="link" label={t('auth.backToLogin')} onPress={() => switchMode('login')} />
        </View>
      ) : (
        <View style={styles.form}>
          <ProviderButtons />
          <EmailField value={email} onChangeText={setEmail} returnKeyType="next" onSubmitEditing={() => passwordRef.current?.focus()} />
          <Input
            ref={(node) => {
              passwordRef.current = node;
            }}
            label={t('auth.passwordLabel')}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={() => void submitLogin()}
          />
          <Notice text={error} />
          <Button
            label={t('auth.loginSubmit')}
            onPress={() => void submitLogin()}
            loading={busy}
            disabled={!canSubmitLogin(email, password)}
          />
          <Button variant="link" label={t('auth.forgotPassword')} onPress={() => switchMode('reset')} />
          <View style={styles.footer}>
            <AppText color="ombra70" align="center">
              {t('auth.loginNoAccount')}
            </AppText>
            {/* replace: fra accedi e registrati non si impilano schermate. */}
            <Button variant="secondary" label={t('auth.loginRegisterLink')} onPress={() => router.replace('/registrati')} />
          </View>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.lg },
  footer: { gap: spacing.sm, marginTop: spacing.lg },
});
