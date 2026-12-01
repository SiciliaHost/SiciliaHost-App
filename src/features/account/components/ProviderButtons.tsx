// «Continua con Apple / Google». Un pulsante che non funziona è un rifiuto App Review: compaiono
// solo se configurati (authProviders). Apple vuole il SUO pulsante (linee guida HIG).
import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { authProviders } from '@/config';
import { useLanguage } from '@/i18n';
import { authErrorKey } from '@/site/authErrors';
import { colors, radius, spacing, touch } from '@/theme';
import { AppText, Button } from '@/ui';

import { isUserCancel } from '../authForm';
import { signInWithApple, signInWithGoogle } from '../providers';
import { useText } from '../useText';
import { Notice } from './parts';

function AppleButton({ onPress }: { onPress: () => void }) {
  // Il modulo nativo si carica solo quando il pulsante serve davvero (iOS con Apple acceso).
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- caricato solo se il pulsante serve
  const Apple = require('expo-apple-authentication') as typeof import('expo-apple-authentication');
  return (
    <Apple.AppleAuthenticationButton
      buttonType={Apple.AppleAuthenticationButtonType.CONTINUE}
      buttonStyle={Apple.AppleAuthenticationButtonStyle.BLACK}
      cornerRadius={touch.button / 2}
      style={styles.apple}
      onPress={onPress}
    />
  );
}

export function ProviderButtons() {
  const providers = authProviders(Platform.OS);
  const { language } = useLanguage();
  const t = useText();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!providers.apple && !providers.google) return null;

  async function run(signIn: (value: typeof language) => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await signIn(language);
    } catch (caught) {
      if (!isUserCancel(caught)) setError(t(`auth.errors.${authErrorKey(caught)}`));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.box}>
      {providers.apple ? <AppleButton onPress={() => void run(signInWithApple)} /> : null}
      {providers.google ? (
        <Button variant="secondary" label={t('auth.googleContinue')} loading={busy} onPress={() => void run(signInWithGoogle)} />
      ) : null}
      <Notice text={error} />
      <View style={styles.divider}>
        <View style={styles.line} />
        <AppText variant="small" color="ombra70" align="center" style={styles.dividerText}>
          {t('auth.orDivider')}
        </AppText>
        <View style={styles.line} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: spacing.md },
  apple: { height: touch.button, borderRadius: radius.pill },
  divider: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  line: { flex: 1, height: 1, backgroundColor: colors.ombra12 },
  dividerText: { flexShrink: 1 },
});
