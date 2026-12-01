// Email da verificare. La verifica avviene nel browser, l'app non lo sa: «Ho verificato» (e il
// ritorno in primo piano) rileggono l'utente e rinnovano il token PRIMA di qualunque callable
// (specifica §9-bis).
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { useAuth } from '@/auth';
import { useLanguage } from '@/i18n';
import { authErrorKey } from '@/site/authErrors';
import { AppText, Button, Card } from '@/ui';

import { resendVerification } from '../authActions';
import { signOutGoogle } from '../providers';
import { useText } from '../useText';
import { Notice } from './parts';

export function VerifyEmailNotice({ offerOtherAccount = false }: { offerOtherAccount?: boolean }) {
  const { user, refreshUser, signOut } = useAuth();
  const { language } = useLanguage();
  const t = useText();
  const [busy, setBusy] = useState<'check' | 'resend' | null>(null);
  const [message, setMessage] = useState<{ text: string; tone: 'error' | 'info' } | null>(null);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshUser().catch(() => undefined);
    });
    return () => subscription.remove();
  }, [refreshUser]);

  async function check() {
    setBusy('check');
    setMessage(null);
    try {
      const refreshed = await refreshUser();
      if (!refreshed?.emailVerified) setMessage({ text: t('profile.verifyStillPending'), tone: 'info' });
    } catch (error) {
      setMessage({ text: t(`auth.errors.${authErrorKey(error)}`), tone: 'error' });
    } finally {
      setBusy(null);
    }
  }

  async function resend() {
    setBusy('resend');
    setMessage(null);
    try {
      await resendVerification(language);
      setMessage({ text: t('profile.verifyResent'), tone: 'info' });
    } catch (error) {
      const key = authErrorKey(error);
      setMessage({ text: t(key === 'generic' ? 'profile.verifyError' : `auth.errors.${key}`), tone: 'error' });
    } finally {
      setBusy(null);
    }
  }

  return (
    <Card>
      <AppText variant="cardTitle" accessibilityRole="header">
        {t('profile.verifyTitle')}
      </AppText>
      <AppText color="ombra70">{t('app.account.verify.body', { email: user?.email ?? '' })}</AppText>
      <Button label={t('profile.verifyDone')} onPress={check} loading={busy === 'check'} disabled={busy === 'resend'} />
      <Button variant="secondary" label={t('profile.verifyResend')} onPress={resend} loading={busy === 'resend'} disabled={busy === 'check'} />
      <Notice text={message?.text} tone={message?.tone} />
      {offerOtherAccount ? (
        <Button
          variant="link"
          label={t('app.account.verify.otherAccount')}
          onPress={() => {
            signOut()
              .then(signOutGoogle)
              .catch(() => undefined);
          }}
        />
      ) : null}
    </Card>
  );
}
