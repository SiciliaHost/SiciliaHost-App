// «Crea il tuo account». La lingua preferita è quella dell'app (si cambia dal Profilo).
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';

import { useAuth } from '@/auth';
import { useLanguage } from '@/i18n';
import { authErrorKey } from '@/site/authErrors';
import { colors, spacing, touch } from '@/theme';
import { AppText, Button, Header, Input, LoadingState, Screen } from '@/ui';

import { register } from '../authActions';
import { registerProblem } from '../authForm';
import { useLeaveWhenSignedIn } from '../useLeaveWhenSignedIn';
import { useText } from '../useText';
import { Notice } from './parts';
import { ProviderButtons } from './ProviderButtons';
import { VerifyEmailNotice } from './VerifyEmailNotice';

export function RegisterView({ testID }: { testID: string }) {
  const router = useRouter();
  const t = useText();
  const { language } = useLanguage();
  const { user } = useAuth();
  const { leaving } = useLeaveWhenSignedIn();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const emailRef = useRef<{ focus(): void } | null>(null);
  const passwordRef = useRef<{ focus(): void } | null>(null);

  const fields = { name, email, password, consent };
  const problem = registerProblem(fields);
  const consentText = `${t('auth.consentPrefix')}${t('auth.consentPrefix').endsWith("'") ? '' : ' '}${t('auth.consentPrivacyLink')} ${t('auth.consentMiddle')} ${t('auth.consentTermsLink')}`;

  async function submit() {
    if (busy || problem === 'incomplete') return;
    if (problem === 'passwordTooShort') {
      setError(t('auth.passwordTooShort'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await register({ name, email, password }, language);
    } catch (caught) {
      setError(t(`auth.errors.${authErrorKey(caught)}`));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen testID={testID} scroll header={<Header title={t('auth.registerTitle')} />}>
      {leaving ? (
        <LoadingState rows={1} />
      ) : user ? (
        <VerifyEmailNotice offerOtherAccount />
      ) : (
        <View style={styles.form}>
          <ProviderButtons />
          <Input
            label={t('auth.nameLabel')}
            value={name}
            onChangeText={setName}
            autoComplete="name"
            textContentType="name"
            returnKeyType="next"
            onSubmitEditing={() => emailRef.current?.focus()}
          />
          <Input
            ref={(node) => {
              emailRef.current = node;
            }}
            label={t('auth.emailLabel')}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="username"
            returnKeyType="next"
            onSubmitEditing={() => passwordRef.current?.focus()}
          />
          <Input
            ref={(node) => {
              passwordRef.current = node;
            }}
            label={t('auth.passwordLabel')}
            hint={t('auth.passwordHint')}
            value={password}
            onChangeText={(value) => {
              setPassword(value);
              setError(null);
            }}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="done"
          />
          <View style={styles.consent}>
            <Switch
              value={consent}
              onValueChange={setConsent}
              accessibilityLabel={consentText}
              trackColor={{ true: colors.ombra, false: colors.ombra25 }}
              thumbColor={colors.calcePuro}
              ios_backgroundColor={colors.ombra25}
            />
            <AppText variant="small" color="ombra70" style={styles.consentText}>
              {consentText}
            </AppText>
          </View>
          <View style={styles.legal}>
            <Button variant="link" label={t('app.core.routes.privacy')} onPress={() => router.push('/privacy')} />
            <Button variant="link" label={t('app.core.routes.terms')} onPress={() => router.push('/termini')} />
          </View>
          <Notice text={error} />
          <Button label={t('auth.registerSubmit')} onPress={() => void submit()} loading={busy} disabled={problem === 'incomplete'} />
          <View style={styles.footer}>
            <AppText color="ombra70" align="center">
              {t('auth.registerHaveAccount')}
            </AppText>
            <Button variant="secondary" label={t('auth.registerLoginLink')} onPress={() => router.replace('/accedi')} />
          </View>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.lg },
  consent: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: touch.min },
  consentText: { flex: 1 },
  legal: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.lg, marginTop: -spacing.sm },
  footer: { gap: spacing.sm, marginTop: spacing.lg },
});
